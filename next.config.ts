import type { NextConfig } from "next";
import { HIDDEN_PAGES } from "./app/lib/hiddenPages";
import { MAP_HOST } from "./app/route-planner/mapStyle";
import { MAP_SERVICE } from "./app/lib/mapService";

// The planner cannot plan a trip without this key, so a deployment without it must not replace a working one.
const host = process.env.VERCEL ? "Vercel" : process.env.NETLIFY ? "Netlify" : null;
const deployment = process.env.VERCEL_ENV ?? process.env.CONTEXT ?? "local";
const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.COMMIT_REF ?? "").slice(0, 7);
const mapKey = MAP_SERVICE === "tomtom" ? "TOMTOM_API_KEY" : "GOOGLE_MAPS_API_KEY";
if (host && !process.env[mapKey]?.trim()) {
  const missing = `${mapKey} is not set for the ${deployment} environment. Add it in ${host}, then redeploy.`;
  if (deployment === "production") throw new Error(missing);
  console.warn(missing);
}

// What the pages may load, and from where. Anything else is blocked by the browser, so
// a new outside service must be added here before it works.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "") ?? "";
const dev = process.env.NODE_ENV === "development";
const contentRules = [
  "default-src 'self'",
  // Next.js and the Meta pixel use scripts inside the page.
  `script-src 'self' 'unsafe-inline' https://connect.facebook.net${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https://www.facebook.com ${supabase}`,
  `media-src 'self' blob: ${supabase}`,
  `connect-src 'self' ${supabase} ${supabase.replace(/^http/, "ws")} https://www.facebook.com https://connect.facebook.net ${MAP_HOST}${dev ? " ws:" : ""}`,
  // The planner map does its drawing work in the background.
  "worker-src 'self' blob:",
  `frame-src https://www.facebook.com${MAP_SERVICE === "google" ? " https://www.google.com" : ""}`,
  "form-action 'self' https://www.facebook.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].map((rule) => rule.trim()).join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentRules },
  // Other sites cannot show ours inside a frame to trick people into clicking.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  // Hidden pages use the camera and microphone for calls. Nothing uses the rest.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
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
