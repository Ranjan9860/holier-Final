import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.DOCKER_BUILD === "1" && { output: "standalone" }),
  // Dev only: hosts allowed to load the dev server's JS. If a phone on the network is not listed,
  // every /_next chunk returns 403, the page never hydrates (taps do nothing, loaders spin forever).
  // Wildcards cover any device on a private network, so a changing DHCP address can't break it.
  allowedDevOrigins: ["127.0.0.1", "*.test", "192.168.*.*", "10.*.*.*", "172.*.*.*"],
  images: {
    maximumRedirects: 0,
  },
};

export default nextConfig;
