import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  turbopack: {
    root: process.cwd(),
  },
  allowedDevOrigins: ["40.160.86.116"],
};

export default nextConfig;
