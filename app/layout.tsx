import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./site.css";
import Header from "./component/header";
import Footer from "./component/site/Footer";
import MetaPixel from "./component/MetaPixel";

// ✅ This is the CORRECT way to set viewport in Next.js App Router
// Adding <meta viewport> inside <head> JSX does NOT work in production
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: { default: "LoadOps AI: route and profit planner for truckers", template: "%s | LoadOps AI" },
  description: "Enter your pickup, delivery, truck and load. See the route, weather, fuel cost, rest areas and estimated profit before you drive.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        <MetaPixel />
        <Header />

        <main>{children}</main>

        <Footer />
      </body>
    </html>
  );
}