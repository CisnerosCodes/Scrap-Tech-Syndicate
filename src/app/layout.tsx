import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import CRTOverlay from "@/components/CRTOverlay";

export const metadata: Metadata = {
  title: "ScrapTech Syndicate",
  description: "Scan. Salvage. Sustain. — AI-powered e-waste assessment tool.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-deep-black text-gray-200 font-mono">
        <CRTOverlay />
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
