import { convexClient } from "@convex-dev/better-auth/client/plugins";
import {
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { workspaceAc, workspaceRoles } from "@/lib/auth-permissions";
import { safeRedirectPath } from "@/lib/utils";

export const authClient = createAuthClient({
  plugins: [
    organizationClient({
      ac: workspaceAc,
      roles: workspaceRoles,
      teams: {
        enabled: true,
      },
    }),
    twoFactorClient({
      onTwoFactorRedirect: () => {
        if (typeof window === "undefined") return;
        const params = new URLSearchParams({ twoFactor: "1" });
        const safeRedirect = safeRedirectPath(
          new URLSearchParams(window.location.search).get("redirect"),
          "",
        );
        if (safeRedirect) params.set("redirect", safeRedirect);
        window.location.href = `/sign-in?${params.toString()}`;
      },
    }),
    convexClient(),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  organization: orgClient,
  twoFactor: twoFactorAuthClient,
} = authClient;
