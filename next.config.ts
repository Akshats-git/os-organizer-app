import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  redirects: async () => [{ source: "/repos", destination: "/lines", permanent: false }],
};

export default nextConfig;
