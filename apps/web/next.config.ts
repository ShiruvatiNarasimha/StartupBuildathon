import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ledgerline/ui", "@ledgerline/tokens", "@ledgerline/core", "@ledgerline/db", "@ledgerline/lab", "@ledgerline/sdk"],
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
