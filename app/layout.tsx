import type { Metadata } from "next";
import "./globals.css";
import "./market-cabins.css";

export const metadata: Metadata = {
  title: "Jingle Junction · 叮铃集市",
  description: "Choose a holiday look, pick a name, and wander through a cozy Christmas market together.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
