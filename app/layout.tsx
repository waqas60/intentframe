import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "IntentFrame — Find what gets in the way",
  description:
    "See your website through your visitor's eyes. Capture desktop and mobile views and uncover visible usability problems before they cost attention.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-[#2563EB]/15 selection:text-[#0F172A]">
        <MotionProvider>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
