"use client";

import { useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuLightbulb, LuMail, LuSend } from "react-icons/lu";

export default function ContactPage() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      form.reset();
      setStatus("sent");
    } catch (err) {
      console.error("Contact form failed:", err);
      setStatus("failed");
    }
  };

  return (
    <div className="lo">
      <section className="hero home contact">
        <div>
          <div className="badge"><span className="dot" />We reply within 1 business day</div>
          <h1>Questions?<br /><em>Write to us.</em></h1>
          <p className="hero-sub">Ask about the planner, your plan or your account.</p>
          <div className="contact-ways">
            <a href="mailto:support@loadopsai.co"><i aria-hidden="true"><LuMail /></i><span><b>support@loadopsai.co</b>Email us from the address on your account</span></a>
            <Link href="/help-center"><i aria-hidden="true"><LuLightbulb /></i><span><b>Help Center</b>Quick answers about trips, billing and your account</span></Link>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><LuSend aria-hidden="true" />Send us a message</div>
          <form onSubmit={send} className="panel-body form-stack">
            <label className="field">Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
            <label className="field">Your email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label className="field">Message<textarea name="message" required maxLength={5000} /></label>
            <label className="trap" aria-hidden="true">Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
            <div role="status">
              {status === "sent" && <p className="msg">Your message was sent. We will reply by email.</p>}
              {status === "failed" && <p className="msg bad">Your message was not sent. Please email support@loadopsai.co instead.</p>}
            </div>
            <button className="btn wide" disabled={status === "sending"}>{status === "sending" ? "Sending…" : <>Send Message<LuArrowRight aria-hidden="true" /></>}</button>
          </form>
        </div>
      </section>
    </div>
  );
}
