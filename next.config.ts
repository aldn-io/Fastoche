import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The container image builds with NEXT_OUTPUT=standalone; local builds stay normal.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // The big screen's old addresses, still in bookmarks and browser histories.
  async redirects() {
    return [
      { source: "/salle", destination: "/room", permanent: true },
      {
        source: "/",
        has: [{ type: "query", key: "ecran", value: "(?<code>[A-Za-z]{4})" }],
        destination: "/?screen=:code",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
