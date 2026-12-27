import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { type BetterAuthOptions, betterAuth } from "better-auth/minimal";
import { organization, twoFactor } from "better-auth/plugins";
import { workspaceAc, workspaceRoles } from "../lib/auth-permissions";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import authConfig from "./auth.config";
import authSchema from "./betterAuth/schema";
import { resend } from "./emails";
import { buildInvitationEmail } from "./lib/invitationEmail";

const siteUrl = (
  process.env.SITE_URL?.trim() || "http://localhost:3000"
).replace(/\/+$/, "");

export const authComponent = createClient<DataModel, typeof authSchema>(
  components.betterAuth,
  {
    local: {
      schema: authSchema,
    },
  },
);

export const createAuthOptions = (ctx: GenericCtx<DataModel>) => {
  const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    };
  }
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    };
  }

  return {
    appName: "VoiceBrief",
    baseURL: siteUrl,
    trustedOrigins: [siteUrl, "http://localhost:3000"],
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
    },
    socialProviders,
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5,
      },
    },
    plugins: [
      organization({
        ac: workspaceAc,
        roles: workspaceRoles,
        creatorRole: "owner",
        membershipLimit: 100,
        invitationExpiresIn: 60 * 60 * 24 * 7,
        // Account email verification is not enabled in this MVP. Better Auth
        // defaults this to true for Convex-assigned IDs, which would block
        // invited email/password users from accepting. Acceptance still checks
        // that the signed-in session email matches the invitation recipient.
        requireEmailVerificationOnInvitation: false,
        teams: {
          enabled: true,
          maximumTeams: 25,
          allowRemovingAllTeams: false,
        },
        async sendInvitationEmail(data) {
          const from = process.env.RESEND_FROM_EMAIL?.trim();
          if (!from) {
            throw new Error(
              "RESEND_FROM_EMAIL is not set in the Convex environment. Configure a verified Resend sender address before inviting teammates.",
            );
          }

          // Better Auth uses this callback from its HTTP action, but guard the
          // runtime context so the email queue can only be reached with a
          // mutation/action capability.
          if (!("runMutation" in ctx)) {
            throw new Error(
              "Invitation email delivery requires a Convex action or mutation context.",
            );
          }

          const expiresAt = data.invitation.expiresAt;
          const expiryKey = new Date(expiresAt).getTime();
          const email = buildInvitationEmail({
            invitationId: data.id,
            organizationName: data.organization.name,
            inviterName: data.inviter.user.name || data.inviter.user.email,
            inviterEmail: data.inviter.user.email,
            recipientEmail: data.email,
            role: data.role,
            expiresAt,
            siteUrl,
          });

          await resend.sendEmail(ctx, {
            from,
            to: data.email,
            subject: email.subject,
            html: email.html,
            text: email.text,
            // Re-inviting refreshes expiresAt, so intentional resends create a
            // new key while transport retries still dedupe.
            idempotencyKey: `workspace-invitation:${data.id}:${Number.isNaN(expiryKey) ? "initial" : expiryKey}`,
          });
        },
      }),
      twoFactor({
        issuer: "VoiceBrief",
      }),
      convex({ authConfig }),
    ],
  } satisfies BetterAuthOptions;
};

export const createAuth = (ctx: GenericCtx<DataModel>) =>
  betterAuth(createAuthOptions(ctx));

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    return user ?? null;
  },
});

export const getSessionContext = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;
    const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
    const session = await auth.api.getSession({ headers });
    const activeOrganizationId =
      (session?.session as { activeOrganizationId?: string | null } | undefined)
        ?.activeOrganizationId ?? null;
    const activeTeamId =
      (session?.session as { activeTeamId?: string | null } | undefined)
        ?.activeTeamId ?? null;

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        image: user.image ?? null,
        twoFactorEnabled: user.twoFactorEnabled ?? false,
      },
      activeOrganizationId,
      activeTeamId,
    };
  },
});
