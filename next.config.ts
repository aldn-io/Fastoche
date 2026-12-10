import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The container image builds with NEXT_OUTPUT=standalone; local builds stay normal.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
