import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 네이버 부동산 이미지 도메인 허용
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.naver.com",
      },
      {
        protocol: "https",
        hostname: "*.pstatic.net",
      },
    ],
  },

  // Turbopack 기본 설정 (Next.js 16+)
  turbopack: {},
};

export default nextConfig;
