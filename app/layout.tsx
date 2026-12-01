import "./styles/global/global.css";

import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Navbar from "./components/Navbar/Navbar";
import PwaSetup from "./components/PwaSetup/PwaSetup";
import SnackbarProvider from "./components/SnackbarProvider/SnackbarProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DuelBoard",
  description: "Fencing tournament system",
  applicationName: "DuelBoard",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "DuelBoard",
    statusBarStyle: "black",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#333333",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="header-container">
          <Link href="/">
            <h1 className="header-logo">⚔️ DuelBoard</h1>
          </Link>
        </header>
        <Navbar />
        <PwaSetup />
        <main>
          <SnackbarProvider>{children}</SnackbarProvider>
        </main>
        <footer className="footer">
          <p>&copy; DuelBoard</p>
        </footer>
      </body>
    </html>
  );
}
