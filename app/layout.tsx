import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "탄소 배출량 계산기",
  description: "운송수단별 탄소 배출량을 계산해보세요",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
