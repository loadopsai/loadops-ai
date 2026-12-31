import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./site.css";
import Header from "./component/header";
import Footer from "./component/site/Footer";
import Script from "next/script";
import MetaPixelPageView from "./component/MetaPixelPageView";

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
const META_PIXEL_ID = "940364195777525";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        <Script
  id="meta-pixel"
  strategy="afterInteractive"
  dangerouslySetInnerHTML={{
    // Links from our emails carry a private login code in the address, so Meta is not loaded for those.
    // Meta would also count each page change a second time and record button presses. Both are off:
    // MetaPixelPageView counts page changes, and the privacy policy promises only visits and sign-ups.
    __html: `if (!/access_token|token_hash|[?&]code=/.test(location.search + location.hash)) {
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');

      fbq.disablePushState = true;
      fbq('set', 'autoConfig', false, '${META_PIXEL_ID}');
      fbq('init', '${META_PIXEL_ID}');
      fbq('track', 'PageView');
      }
    `,
  }}
/>

<MetaPixelPageView />
        <Header />

        <main>{children}</main>

        <Footer />
      </body>
    </html>
  );
}