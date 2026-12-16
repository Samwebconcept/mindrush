import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mindrush/shared", "@mindrush/ui"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
