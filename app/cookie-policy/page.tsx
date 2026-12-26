import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Cookie Policy", description: "How LoadOps AI uses cookies." };

export default function CookiePolicy() {
  const lastUpdated = "May 27, 2026";

  return (
    <main className="lo policy">
      {/* HERO */}
      <section className="hero left">
          <div className="eyebrow">
            Website Data & Tracking
          </div>
          <h1>Cookie <em>Policy</em></h1>
          <p className="hero-sub">
            This Cookie Policy explains how LoadOps AI uses cookies,
            analytics technologies, and tracking tools across our
            AI freight platform, dashboards, and web services.
          </p>
          <div className="policy-meta-row">
            <div className="policy-date">
              Last Updated: {lastUpdated}
            </div>
          </div>
      </section>
      {/* LAYOUT */}
      <div className="policy-layout">
        {/* TOC */}
        <nav className="policy-toc">
          <div className="policy-toc-header">
            Table of Contents
          </div>
          <div className="policy-toc-list">
            {[
              { num: "01", label: "What Are Cookies", href: "#what" },
              { num: "02", label: "Why We Use Cookies", href: "#why" },
              { num: "03", label: "Types of Cookies", href: "#types" },
              { num: "04", label: "Analytics & Tracking", href: "#analytics" },
              { num: "05", label: "Third-Party Cookies", href: "#thirdparty" },
              { num: "06", label: "Managing Cookies", href: "#manage" },
              { num: "07", label: "Security & Privacy", href: "#security" },
              { num: "08", label: "Policy Updates", href: "#updates" },
              { num: "09", label: "Contact Us", href: "#contact" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="policy-toc-item"
              >
                <span className="policy-toc-num">
                  {item.num}
                </span>
                {item.label}
              </a>
            ))}
          </div>
        </nav>
        {/* CONTENT */}
        <div className="policy-content">
          <div className="policy-highlight blue">
            <div className="policy-highlight-text">
              By continuing to use LoadOps AI services,
              dashboards, and freight tools, you consent
              to the use of cookies and similar technologies
              as described in this policy.
            </div>
          </div>
          {/* SECTION 1 */}
          <div className="policy-section" id="what">
            <div className="policy-section-header">
              <div className="policy-section-num">
                01
              </div>
              <h2>What Are Cookies</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                Cookies are small text files stored on your device
                when you visit a website. They help websites remember
                user preferences, improve performance, maintain sessions,
                and provide secure functionality.
              </p>
              <p className="policy-p">
                LoadOps AI uses cookies and related technologies
                to improve user experience across the platform.
              </p>
            </div>
          </div>
          {/* SECTION 2 */}
          <div className="policy-section" id="why">
            <div className="policy-section-header">
              <div className="policy-section-num">
                02
              </div>
              <h2>Why We Use Cookies</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-check-list">
                {[
                  "Maintain secure login sessions and account authentication.",
                  "Remember dashboard preferences and saved filters.",
                  "Improve website speed and performance.",
                  "Analyze platform usage and feature engagement.",
                  "Protect against fraud and unauthorized access attempts.",
                  "Support AI-powered recommendations and personalized experiences.",
                ].map((item, i) => (
                  <div key={i} className="policy-check-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 3 */}
          <div className="policy-section" id="types">
            <div className="policy-section-header">
              <div className="policy-section-num">
                03
              </div>
              <h2>Types of Cookies We Use</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-grid-2">
                {[
                  {
                    title: "Essential Cookies",
                    desc: "Required for core website functionality, authentication, and account security."
                  },
                  {
                    title: "Performance Cookies",
                    desc: "Help improve loading speed, responsiveness, and system reliability."
                  },
                  {
                    title: "Preference Cookies",
                    desc: "Store user settings such as themes, filters, and dashboard preferences."
                  },
                  {
                    title: "Analytics Cookies",
                    desc: "Track platform usage and user interactions for improvement purposes."
                  },
                ].map((card, i) => (
                  <div key={i} className="policy-info-card">
                    <div className="policy-info-card-title">
                      {card.title}
                    </div>
                    <div className="policy-info-card-desc">
                      {card.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 4 */}
          <div className="policy-section" id="analytics">
            <div className="policy-section-header">
              <div className="policy-section-num">
                04
              </div>
              <h2>Analytics & Tracking</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI may use analytics tools to understand
                how users interact with our freight platform,
                dashboards, and AI systems.
              </p>
              <div className="policy-list">
                {[
                  "Page visits and navigation behavior.",
                  "Feature engagement and dashboard activity.",
                  "Device type and browser information.",
                  "Session duration and interaction patterns.",
                  "Performance metrics and error monitoring.",
                ].map((item, i) => (
                  <div key={i} className="policy-list-item">
                    {item}
                  </div>
                ))}
              </div>
              <div className="policy-highlight amber">
                <div className="policy-highlight-text">
                  Analytics information is used solely
                  to improve platform functionality,
                  security, and user experience.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 5 */}
          <div className="policy-section" id="thirdparty">
            <div className="policy-section-header">
              <div className="policy-section-num">
                05
              </div>
              <h2>Third-Party Cookies</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                Some third-party services integrated into
                LoadOps AI may place cookies on your device.
              </p>
              <div className="policy-list">
                {[
                  "Authentication and secure login providers.",
                  "Payment processing systems.",
                  "Cloud hosting infrastructure services.",
                  "Analytics and monitoring tools.",
                  "Embedded mapping and communication services.",
                ].map((item, i) => (
                  <div key={i} className="policy-list-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 6 */}
          <div className="policy-section" id="manage">
            <div className="policy-section-header">
              <div className="policy-section-num">
                06
              </div>
              <h2>Managing Cookies</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                You can manage or disable cookies through
                your browser settings at any time.
              </p>
              <div className="policy-check-list">
                {[
                  "Block all cookies through browser settings.",
                  "Delete previously stored cookies.",
                  "Disable non-essential analytics cookies.",
                  "Control permissions for specific websites.",
                ].map((item, i) => (
                  <div key={i} className="policy-check-item">
                    {item}
                  </div>
                ))}
              </div>
              <div className="policy-highlight red">
                <div className="policy-highlight-text">
                  Disabling essential cookies may affect
                  login functionality, dashboard access,
                  and other core platform features.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 7 */}
          <div className="policy-section" id="security">
            <div className="policy-section-header">
              <div className="policy-section-num">
                07
              </div>
              <h2>Security & Privacy</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI prioritizes user privacy and
                secure data handling across all systems.
              </p>
              <div className="policy-highlight green">
                <div className="policy-highlight-text">
                  We do not sell cookie data or browsing
                  behavior to advertising networks or
                  third-party marketing companies.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 8 */}
          <div className="policy-section" id="updates">
            <div className="policy-section-header">
              <div className="policy-section-num">
                08
              </div>
              <h2>Policy Updates</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                We may update this Cookie Policy periodically
                to reflect changes in technology, legal requirements,
                or platform functionality.
              </p>
              <div className="policy-check-list">
                {[
                  "Updated versions will appear on this page.",
                  "The Last Updated date will be revised.",
                  "Major changes may be announced through the platform.",
                ].map((item, i) => (
                  <div key={i} className="policy-check-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* CONTACT */}
          <div id="contact" className="policy-contact-card">
            <h2>Questions About Cookies?</h2>
            <p className="policy-contact-sub">
              If you have questions regarding cookies,
              tracking technologies, or browser privacy,
              our support team is available to help.
            </p>
            <div className="btn-row">
              <a className="btn" href="mailto:support@loadopsai.co">Contact Support</a>
              <Link className="btn ghost" href="/">Back To Home</Link>
            </div>
          </div>
          {/* FOOTER */}
          <div className="policy-end">
            LoadOps AI · Cookie Policy · Last Updated {lastUpdated}
            <br />
            By using LoadOps AI you consent to our cookie usage.
          </div>
        </div>
      </div>
    </main>
  );
}