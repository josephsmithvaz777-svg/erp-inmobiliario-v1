import type { NextConfig } from "next";

const apiOrigin = process.env.API_PROXY_TARGET ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  experimental: {
    middlewareClientMaxBodySize: "25mb",
  },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
    ],
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
      { source: "/storage/:path*", destination: `${apiOrigin}/storage/:path*` },
    ];
  },
};

export default nextConfig;
