import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LicenseGuard — Certificate expiry monitoring",
    template: "%s · LicenseGuard",
  },
  description:
    "Track digital certificates, monitor validity dates, and get Telegram alerts before anything expires.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
