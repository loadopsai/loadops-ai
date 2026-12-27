import type { NextConfig } from "next";
import { HIDDEN_PAGES } from "./app/lib/hiddenPages";

// The planner cannot plan a trip without this key, so a deployment without it must not replace a working one.
if (process.env.VERCEL && !process.env.GOOGLE_MAPS_API_KEY?.trim()) {
  throw new Error(`GOOGLE_MAPS_API_KEY is not set for the ${process.env.VERCEL_ENV} environment. Add it in Vercel, then redeploy.`);
}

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
