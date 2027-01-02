"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import { mustAsk, onChoice, readChoice, saveChoice } from "@/app/lib/pixelChoice";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const META_PIXEL_ID = "940364195777525";

// Links from our emails carry a private login code in the address, so Meta is not loaded for those.
const PRIVATE_LINK = /access_token|token_hash|[?&]code=/;

// Meta would also count each page change a second time and record button presses. Both are off:
// page changes are counted below, and the privacy policy promises only visits and sign-ups.
const START = `if (!${PRIVATE_LINK}.test(location.search + location.hash)) {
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
}`;

/** Loads the Meta Pixel. Visitors in Canada are asked first, and nothing goes to Meta until they allow it. */
export default function MetaPixel() {
  const pathname = usePathname();
  const [show, setShow] = useState<"nothing" | "box" | "pixel">("nothing");
  const counted = useRef(pathname);

  useEffect(() => {
    // Read now, because logging in soon removes the code from the address.
    if (PRIVATE_LINK.test(location.search + location.hash)) return;
    let open = true;
    const stop = onChoice((choice) => { open = false; setShow(choice === "yes" ? "pixel" : "nothing"); });
    (async () => {
      const choice = readChoice();
      const next = choice === "no" ? "nothing" : choice === "yes" || !(await mustAsk()) ? "pixel" : "box";
      if (open) setShow(next);
    })();
    return () => { open = false; stop(); };
  }, []);

  useEffect(() => {
    if (counted.current === pathname) return;
    counted.current = pathname;
    window.fbq?.("track", "PageView");
  }, [pathname]);

  if (show === "pixel") return <Script id="meta-pixel" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: START }} />;
  if (show === "nothing") return null;
  return (
    <section className="lo ask" aria-label="Your privacy choice">
      <p><b>Can we use the Meta Pixel?</b> It tells Meta, the company behind Facebook, about your visits and sign-up here, for measuring and choosing ads. The planner works either way. <Link href="/cookie-policy">Learn more</Link></p>
      <div>
        <button type="button" className="btn ghost" onClick={() => saveChoice("no")}>No thanks</button>
        <button type="button" className="btn ghost" onClick={() => saveChoice("yes")}>Allow</button>
      </div>
    </section>
  );
}
