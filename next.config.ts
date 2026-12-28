import type { NextConfig } from "next";
import { HIDDEN_PAGES } from "./app/lib/hiddenPages";

// The planner cannot plan a trip without this key, so a deployment without it must not replace a working one.
const host = process.env.VERCEL ? "Vercel" : process.env.NETLIFY ? "Netlify" : null;
const deployment = process.env.VERCEL_ENV ?? process.env.CONTEXT ?? "local";
const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.COMMIT_REF ?? "").slice(0, 7);
if (host && !process.env.GOOGLE_MAPS_API_KEY?.trim()) {
  throw new Error(`GOOGLE_MAPS_API_KEY is not set for the ${deployment} environment. Add it in ${host}, then redeploy.`);
}

const nextConfig: NextConfig = {
  // Which deployment this is. Netlify gives these values only while building, so they are saved here.
  env: { DEPLOYMENT: `${deployment} ${commit}`.trim() },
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
