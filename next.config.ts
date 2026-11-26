import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // lets phones on the same WiFi load the dev server (for scanning shop QR codes in a demo)
  allowedDevOrigins: ["10.107.6.46", "192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
