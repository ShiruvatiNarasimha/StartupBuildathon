import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ledgerline/ui", "@ledgerline/tokens"],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
