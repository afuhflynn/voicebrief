"use client";

import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexReactClient } from "convex/react";
import { type ReactNode, useMemo } from "react";
import { authClient } from "@/lib/auth-client";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

// Convex's default logger generates listener ids with Math.random(), which
// Next.js flags when prerendering this client provider. Forward the same
// console methods directly without the unstable id generation.
const convexLogger = {
  logVerbose: (...args: unknown[]) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(...args);
    }
  },
  log: (...args: unknown[]) => console.log(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

export function isConvexConfigured(): boolean {
  return Boolean(convexUrl && convexUrl.trim().length > 0);
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => {
    const resolvedUrl =
      convexUrl && convexUrl.trim().length > 0
        ? convexUrl
        : "https://placeholder-deployment.convex.cloud";
    return new ConvexReactClient(resolvedUrl, { logger: convexLogger });
  }, []);

  if (!convexUrl || convexUrl.trim().length === 0) {
    // Allow static landing page and /demo preview to render cleanly before env setup.
    return <>{children}</>;
  }

  return (
    <ConvexBetterAuthProvider client={client} authClient={authClient}>
      {children}
    </ConvexBetterAuthProvider>
  );
}
