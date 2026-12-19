import type { Metadata } from "next";
import { Geist_Mono, Inter, Newsreader } from "next/font/google";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "IntentFrame Audit your site and fix what matters",
  description:
    "See your website through a visitor view. Fresh desktop and mobile captures with clear actionable usability findings.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen bg-[#FBF6EC] font-sans text-[#0D1D2C] antialiased selection:bg-[#DDA650]/25 selection:text-[#0D1D2C]">
        <MotionProvider>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
