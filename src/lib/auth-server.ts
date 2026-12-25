import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";

const convexUrl =
  process.env.NEXT_PUBLIC_CONVEX_URL ?? "https://unconfigured.convex.cloud";
const convexSiteUrl =
  process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? "https://unconfigured.convex.site";

export const authServer = convexBetterAuthNextJs({
  convexUrl,
  convexSiteUrl,
});

export const {
  handler,
  preloadAuthQuery,
  isAuthenticated,
  getToken,
  fetchAuthQuery,
  fetchAuthMutation,
  fetchAuthAction,
} = authServer;
