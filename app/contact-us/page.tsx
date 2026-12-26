"use client";

import { useState } from "react";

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
      <div className="lo-wrap lo-two top">
        <div className="lo-stack">
          <h1>Contact us</h1>
          <p className="lo-lead">Ask about the planner, your plan or your account. We reply within 1 business day.</p>
          <p>Email: <a href="mailto:support@loadopsai.co">support@loadopsai.co</a></p>
        </div>
        <form onSubmit={send} className="lo-stack" style={{ alignItems: "stretch" }}>
          <label className="lo-field">Your name<input name="name" required maxLength={100} autoComplete="name" /></label>
          <label className="lo-field">Your email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
          <label className="lo-field">Message<textarea name="message" required maxLength={5000} /></label>
          <label className="lo-trap" aria-hidden="true">Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
          <div role="status">
            {status === "sent" && <p className="lo-msg">Your message was sent. We will reply by email.</p>}
            {status === "failed" && <p className="lo-msg bad">Your message was not sent. Please email support@loadopsai.co instead.</p>}
          </div>
          <button className="lo-btn" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"}</button>
        </form>
      </div>
    </div>
  );
}
