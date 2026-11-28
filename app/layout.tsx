import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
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
  metadataBase: new URL("https://whatsonadluni.com"),
  title: "What's On Adl Uni · Every club event in one place",
  description: "Every club event at Adelaide Uni in one place. Find free food, socials and study sessions.",
  applicationName: "What's On Adl Uni",
  openGraph: {
    siteName: "What's On Adl Uni",
    title: "What's On Adl Uni",
    description: "Every club event at Adelaide Uni in one place. Find free food, socials and study sessions.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

// iPhone: match the browser bar to the page colour and allow full-screen layouts with safe areas
export const viewport: Viewport = {
  themeColor: "#fbf7f0",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-ink">{children}
        <Analytics />
      </body>
    </html>
  );
}
