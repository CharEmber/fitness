import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import ProfileGate from "@/components/ProfileGate";

export const metadata: Metadata = { title: "Fitness", description: "Simple workout and cardio tracker" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ea580c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <ProfileGate />
        <Nav />
        <main className="max-w-2xl mx-auto px-4 pt-4 pb-36 sm:pb-10 sm:pt-20">{children}</main>
      </body>
    </html>
  );
}
