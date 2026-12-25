import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VoiceBrief — Traceable Meeting Intelligence",
    template: "%s · VoiceBrief",
  },
  description:
    "Turn recorded conversations into verified decisions and human-approved action items with full transcript traceability.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-dvh bg-background text-foreground font-sans antialiased">
        <ThemeProvider>
          <NuqsAdapter>
            <ConvexClientProvider>
              {children}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  className:
                    "!bg-popover !text-popover-foreground !border-border !shadow-md !text-xs",
                }}
              />
            </ConvexClientProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}
