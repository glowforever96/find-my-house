import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "서울 아파트 시세 | Find My House",
  description: "네이버 부동산 데이터 기반 서울 25개 구별 아파트 매매가 시세 조회",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head />
      <body className={`${geistSans.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
