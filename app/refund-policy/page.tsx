import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Refund Policy", description: "How LoadOps AI handles payments, cancellations and refunds." };

export default function RefundPolicy() {
  const lastUpdated = "May 27, 2026";

  return (
    <main className="lo policy">
      {/* HERO */}
      <section className="hero left">
          <div className="eyebrow">
            Billing & Payments
          </div>
          <h1>Refund <em>Policy</em></h1>
          <p className="hero-sub">
            This Refund Policy explains how subscription payments,
            cancellations, billing disputes, and refund requests are
            handled across the LoadOps AI platform and AI freight services.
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
              { num: "01", label: "Overview", href: "#overview" },
              { num: "02", label: "Subscription Billing", href: "#billing" },
              { num: "03", label: "Eligible Refunds", href: "#eligible" },
              { num: "04", label: "Non-Refundable Items", href: "#non-refundable" },
              { num: "05", label: "Trial Access", href: "#trial" },
              { num: "06", label: "Chargebacks", href: "#chargebacks" },
              { num: "07", label: "Cancellation Policy", href: "#cancellation" },
              { num: "08", label: "Processing Time", href: "#processing" },
              { num: "09", label: "Fraud Prevention", href: "#fraud" },
              { num: "10", label: "Contact & Support", href: "#contact" },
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
              By subscribing to LoadOps AI services, dashboards,
              AI load alerts, dispatcher tools, broker tools,
              or carrier systems, you agree to this Refund Policy.
            </div>
          </div>
          {/* SECTION 1 */}
          <div className="policy-section" id="overview">
            <div className="policy-section-header">
              <div className="policy-section-num">
                01
              </div>
              <h2>Overview</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI offers digital software services,
                AI-powered freight tools, load matching systems,
                communication dashboards, and subscription-based
                access plans for carriers, dispatchers, and brokers.
              </p>
              <p className="policy-p">
                Because our services are digital and immediately accessible,
                refunds are limited and subject to the conditions
                outlined in this policy.
              </p>
              <div className="policy-highlight green">
                <div className="policy-highlight-text">
                  We believe in fair and transparent billing practices.
                  If a legitimate issue occurs, our support team will
                  review your case promptly.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 2 */}
          <div className="policy-section" id="billing">
            <div className="policy-section-header">
              <div className="policy-section-num">
                02
              </div>
              <h2>Subscription Billing</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-check-list">
                {[
                  "Subscriptions are billed monthly or annually depending on the selected plan.",
                  "Payments are automatically renewed unless canceled before the next billing cycle.",
                  "Users are responsible for maintaining accurate billing information.",
                  "Invoices and receipts are automatically generated after successful payment.",
                  "Platform access may be restricted if payment fails or becomes overdue.",
                ].map((item, i) => (
                  <div key={i} className="policy-check-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 3 */}
          <div className="policy-section" id="eligible">
            <div className="policy-section-header">
              <div className="policy-section-num">
                03
              </div>
              <h2>Eligible Refunds</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                Refunds may be approved under the following circumstances:
              </p>
              <div className="policy-list">
                {[
                  "Duplicate payments caused by a billing error.",
                  "Unauthorized transactions confirmed after investigation.",
                  "Platform-wide technical failures preventing access for extended periods.",
                  "Subscription charges made after a valid cancellation request.",
                  "Accidental overbilling verified by our finance team.",
                ].map((item, i) => (
                  <div key={i} className="policy-list-item">
                    {item}
                  </div>
                ))}
              </div>
              <div className="policy-highlight amber">
                <div className="policy-highlight-text">
                  Refund requests must be submitted within 7 days
                  of the original payment date.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 4 */}
          <div className="policy-section" id="non-refundable">
            <div className="policy-section-header">
              <div className="policy-section-num">
                04
              </div>
              <h2>Non-Refundable Items</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-grid-2">
                {[
                  {
                    title: "Used Subscription Time",
                    desc: "Partial usage of subscription periods is non-refundable."
                  },
                  {
                    title: "Completed AI Services",
                    desc: "AI-generated load alerts and completed platform operations cannot be refunded."
                  },
                  {
                    title: "Custom Integrations",
                    desc: "Custom setup work and integrations are final once delivered."
                  },
                  {
                    title: "User Error",
                    desc: "Refunds are not issued for accidental purchases caused by user negligence."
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
          {/* SECTION 5 */}
          <div className="policy-section" id="trial">
            <div className="policy-section-header">
              <div className="policy-section-num">
                05
              </div>
              <h2>Trial Access</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                If LoadOps AI offers free trials or promotional access,
                users are responsible for canceling before the trial ends
                to avoid automatic billing.
              </p>
              <div className="policy-highlight blue">
                <div className="policy-highlight-text">
                  Charges generated after a trial period ends
                  are considered valid unless canceled beforehand.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 6 */}
          <div className="policy-section" id="chargebacks">
            <div className="policy-section-header">
              <div className="policy-section-num">
                06
              </div>
              <h2>Chargebacks</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                Users are encouraged to contact LoadOps AI support
                before initiating a chargeback through their bank
                or payment provider.
              </p>
              <div className="policy-highlight red">
                <div className="policy-highlight-text">
                  Fraudulent or abusive chargebacks may result in
                  immediate account suspension and permanent restriction
                  from the platform.
                </div>
              </div>
            </div>
          </div>
          {/* SECTION 7 */}
          <div className="policy-section" id="cancellation">
            <div className="policy-section-header">
              <div className="policy-section-num">
                07
              </div>
              <h2>Cancellation Policy</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-check-list">
                {[
                  "Subscriptions can be canceled anytime from the account dashboard.",
                  "Cancellation stops future billing but does not retroactively refund prior payments.",
                  "Access remains active until the current billing period expires.",
                  "Deleted accounts may lose access to stored load data and dashboard settings.",
                ].map((item, i) => (
                  <div key={i} className="policy-check-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 8 */}
          <div className="policy-section" id="processing">
            <div className="policy-section-header">
              <div className="policy-section-num">
                08
              </div>
              <h2>Processing Time</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                Approved refunds are typically processed within
                5–10 business days depending on your payment provider
                and banking institution.
              </p>
              <div className="policy-list">
                {[
                  "Credit card refunds may take additional banking time.",
                  "International payment processing may experience delays.",
                  "Refund status updates may be sent through email notifications.",
                ].map((item, i) => (
                  <div key={i} className="policy-list-item">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* SECTION 9 */}
          <div className="policy-section" id="fraud">
            <div className="policy-section-header">
              <div className="policy-section-num">
                09
              </div>
              <h2>Fraud Prevention</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI actively monitors suspicious activity,
                fake refund requests, payment abuse, and unauthorized
                access attempts to protect the platform and users.
              </p>
              <div className="policy-highlight amber">
                <div className="policy-highlight-text">
                  Accounts associated with fraudulent behavior
                  may be permanently removed without refund eligibility.
                </div>
              </div>
            </div>
          </div>
          {/* CONTACT */}
          <div id="contact" className="policy-contact-card">
            <h2>Billing Questions?</h2>
            <p className="policy-contact-sub">
              If you have questions regarding payments,
              cancellations, subscriptions, or refund eligibility,
              our support team is available to assist you.
            </p>
            <div className="btn-row">
              <a className="btn" href="mailto:support@loadopsai.co">Contact Support</a>
              <Link className="btn ghost" href="/">Back To Home</Link>
            </div>
          </div>
          {/* FOOTER */}
          <div className="policy-end">
            LoadOps AI · Refund Policy · Last Updated {lastUpdated}
            <br />
            By using LoadOps AI services you agree to this policy.
          </div>
        </div>
      </div>
    </main>
  );
}