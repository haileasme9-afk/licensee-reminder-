import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LicenseGuard — License expiry monitoring",
    template: "%s · LicenseGuard",
  },
  description:
    "Track software licenses, see every renewal date, and get Telegram alerts before anything expires.",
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
