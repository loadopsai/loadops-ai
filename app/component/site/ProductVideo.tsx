"use client";

import { useEffect, useRef, useState } from "react";
import { LuPause, LuPlay } from "react-icons/lu";

const LABEL = "The route planner in use: a load is entered, then the plan shows the profit, the costs, the stops and the weather.";

/** The computer recording, or the phone recording on small screens. */
export default function ProductVideo() {
  return <div className="videos"><Recording screen="computer" /><Recording screen="phone" /></div>;
}

/** A silent recording of the planner. It loads and plays only while it is on screen. */
export function Recording({ screen }: { screen: "computer" | "phone" }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    stopped.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) el.pause();
      else if (!stopped.current) el.play().catch(() => {}); // Some phones block this in low power mode. The button still works.
    }, { threshold: 0.25 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    stopped.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <div className={`video ${screen}`}>
      <video
        ref={video} src={`/video/planner-${screen}.mp4`} poster={`/video/planner-${screen}.jpg`} aria-label={LABEL}
        muted loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      />
      <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>{playing ? <LuPause aria-hidden="true" /> : <LuPlay aria-hidden="true" />}</button>
    </div>
  );
}
