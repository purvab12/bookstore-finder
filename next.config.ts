import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async rewrites() {
    return ["/", "/index.html", "/bookstores"].map(source => ({ source, destination: "/directory.html" }));
  },
  async redirects() {
    return [
      { source: "/bookstore.html", destination: "/bookstores", permanent: false },
    ];
  },
};

export default config;
