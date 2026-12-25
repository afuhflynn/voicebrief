"use client";

import * as React from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { authClient } from "@/lib/auth-client";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

const ConvexConfiguredContext = React.createContext<boolean>(false);

export function useConvexConfigured(): boolean {
  return React.useContext(ConvexConfiguredContext);
}

let cachedClient: ConvexReactClient | null = null;
function getConvexClient(url: string): ConvexReactClient {
  if (!cachedClient) {
    cachedClient = new ConvexReactClient(url);
  }
  return cachedClient;
}

export function ConvexClientProvider({
  children,
  initialToken,
}: {
  children: React.ReactNode;
  initialToken?: string | null;
}) {
  if (!convexUrl || convexUrl.includes("unconfigured.convex.cloud")) {
    return (
      <ConvexConfiguredContext.Provider value={false}>
        {children}
      </ConvexConfiguredContext.Provider>
    );
  }

  return (
    <ConvexConfiguredContext.Provider value={true}>
      <ConvexBetterAuthProvider
        client={getConvexClient(convexUrl)}
        authClient={authClient}
        initialToken={initialToken}
      >
        {children}
      </ConvexBetterAuthProvider>
    </ConvexConfiguredContext.Provider>
  );
}
