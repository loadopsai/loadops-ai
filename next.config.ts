import type { NextConfig } from "next";
import { HIDDEN_PAGES } from "./app/lib/hiddenPages";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      ...Object.entries(HIDDEN_PAGES).map(([source, destination]) => ({
        source,
        destination,
        permanent: false,
      })),
      // Old links used /contact, which never existed.
      { source: "/contact", destination: "/contact-us", permanent: true },
    ];
  },
};

export default nextConfig;
