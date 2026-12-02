import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // The webpack filesystem cache is flaky on some Windows setups (antivirus /
  // file-lock issues produce ENOENT errors for .pack.gz files and a corrupted
  // .next directory). Disabling it in development keeps `next dev` stable.
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
