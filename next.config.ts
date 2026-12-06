import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/bookstore.html", destination: "/bookstores", permanent: false },
    ];
  },
};

export default config;
