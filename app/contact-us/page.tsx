"use client";

import { useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuCreditCard, LuLightbulb, LuMail, LuRoute } from "react-icons/lu";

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
      <section className="hero left">
        <div className="eyebrow">Get in touch</div>
        <h1>Contact <em>LoadOps AI</em></h1>
        <p className="hero-sub">Ask about the planner, your plan or your account. We reply within 1 business day.</p>
      </section>
      <div className="cols right">
        <div className="box">
          <div className="panel-head"><LuMail aria-hidden="true" />Send us a message</div>
          <form onSubmit={send} className="panel-body form-stack">
            <label className="field">Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
            <label className="field">Your email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
            <label className="field">Message<textarea name="message" required maxLength={5000} /></label>
            <label className="trap" aria-hidden="true">Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
            <div role="status">
              {status === "sent" && <p className="msg">Your message was sent. We will reply by email.</p>}
              {status === "failed" && <p className="msg bad">Your message was not sent. Please email support@loadopsai.co instead.</p>}
            </div>
            <button className="btn" disabled={status === "sending"}>{status === "sending" ? "Sending…" : <>Send Message<LuArrowRight aria-hidden="true" /></>}</button>
          </form>
        </div>
        <div className="side">
          <div className="darkbox">
            <h2>Email us</h2>
            <p>For help with your account, plan or the planner.</p>
            <a href="mailto:support@loadopsai.co">support@loadopsai.co</a>
          </div>
          <div className="box">
            <div className="box-head">Quick links</div>
            <Link className="box-row" href="/help-center"><span aria-hidden="true"><LuLightbulb /></span>Help Center</Link>
            <Link className="box-row" href="/pricing"><span aria-hidden="true"><LuCreditCard /></span>Pricing</Link>
            <Link className="box-row" href="/how-it-works"><span aria-hidden="true"><LuRoute /></span>How it works</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
