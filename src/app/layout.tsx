import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "分帳記帳",
  description: "多人即時分帳，分享網址即可加入",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
