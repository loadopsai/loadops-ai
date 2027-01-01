"use client";

import { useEffect, useState } from "react";
import { mustAsk, onChoice, readChoice, saveChoice, type PixelChoice } from "@/app/lib/pixelChoice";

/** Turns the Meta Pixel on or off in this browser. */
export default function PixelSwitch() {
  const [now, setNow] = useState<PixelChoice | null>(null);

  useEffect(() => {
    let open = true;
    const stop = onChoice(setNow);
    (async () => {
      const choice = readChoice() ?? ((await mustAsk()) ? "no" : "yes");
      if (open) setNow((heard) => heard ?? choice);
    })();
    return () => { open = false; stop(); };
  }, []);

  if (!now) return null;
  return (
    <div className="pixel-switch">
      <p role="status">The Meta Pixel is <b>{now === "yes" ? "on" : "off"}</b> in this browser.</p>
      <button type="button" className="btn ghost" onClick={() => saveChoice(now === "yes" ? "no" : "yes")}>{now === "yes" ? "Turn it off" : "Turn it on"}</button>
    </div>
  );
}
