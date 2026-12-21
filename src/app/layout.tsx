import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { AdsterraBanner320x50 } from "@/components/AdsterraBanner320x50";
import { LegalFooter } from "@/components/LegalFooter";

export const metadata: Metadata = {
  title: "EarnTasks - Complete offers, earn rewards",
  description:
    "EarnTasks is a global rewards platform. Complete real offers, earn points, invite friends, and redeem for gaming rewards.",
  other: {
    "google-site-verification": "XlBf3qAiS14-48s1CNqsmbCaOTAhNTI2TtVFrCU9CjM",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0714",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-brand-bg pb-16 font-sans text-white antialiased">
        {children}
        <LegalFooter />
        <WhatsAppButton />
        <AdsterraBanner320x50 />
      </body>
    </html>
  );
}
