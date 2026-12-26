import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Terms of Service", description: "The terms for using LoadOps AI." };

export default function TermsOfService() {
  const lastUpdated = "May 27, 2026";
  const effectiveDate = "January 1, 2026";

  return (
    <main className="lo policy">
      {/* ── HERO ── */}
      <section className="hero left">
          <div className="eyebrow">Legal</div>
          <h1>Terms of <em>Service</em></h1>
          <p className="hero-sub">
            These Terms of Service govern your access to and use of LoadOps AI — including our load board, AI matching engine,
            dispatcher hub, carrier and broker dashboards, chat system, and all related services. Please read them carefully.
          </p>
          <div className="policy-meta-row">
            <div className="policy-date">Last Updated: {lastUpdated}</div>
            <div className="policy-date">Effective: {effectiveDate}</div>
          </div>
      </section>
      {/* ── LAYOUT ── */}
      <div className="policy-layout">
        {/* ── SIDEBAR TOC ── */}
        <nav className="policy-toc">
          <div className="policy-toc-header">Table of Contents</div>
          <div className="policy-toc-list">
            {[
              { num: "01", label: "Acceptance of Terms",        href: "#acceptance"    },
              { num: "02", label: "Eligibility",                href: "#eligibility"   },
              { num: "03", label: "Platform Description",       href: "#platform"      },
              { num: "04", label: "User Roles & Accounts",      href: "#accounts"      },
              { num: "05", label: "Permitted Use",              href: "#permitted"     },
              { num: "06", label: "Prohibited Activities",      href: "#prohibited"    },
              { num: "07", label: "AI Matching System",         href: "#ai"            },
              { num: "08", label: "Load Posting & Booking",     href: "#loads"         },
              { num: "09", label: "Dispatcher Profiles",        href: "#dispatchers"   },
              { num: "10", label: "Payments & Subscriptions",   href: "#payments"      },
              { num: "11", label: "Communication & Chat",       href: "#chat"          },
              { num: "12", label: "Intellectual Property",      href: "#ip"            },
              { num: "13", label: "Disclaimers",                href: "#disclaimers"   },
              { num: "14", label: "Limitation of Liability",   href: "#liability"     },
              { num: "15", label: "Indemnification",            href: "#indemnity"     },
              { num: "16", label: "Termination",                href: "#termination"   },
              { num: "17", label: "Governing Law",              href: "#governing"     },
              { num: "18", label: "Changes to Terms",           href: "#changes"       },
              { num: "19", label: "Contact Us",                 href: "#contact"       },
            ].map((item) => (
              <a key={item.href} href={item.href} className="policy-toc-item">
                <span className="policy-toc-num">{item.num}</span>{item.label}
              </a>
            ))}
          </div>
        </nav>
        {/* ── CONTENT ── */}
        <div className="policy-content">
          {/* BINDING NOTICE */}
          <div className="policy-highlight red">
            <div className="policy-highlight-text">
              <b>IMPORTANT — PLEASE READ CAREFULLY.</b> By creating an account, accessing, or using LoadOps AI in any way, you agree to be legally bound by these Terms of Service and our Privacy Policy. If you do not agree to these terms, you must immediately discontinue use of the platform. These terms contain a limitation of liability clause and dispute resolution provisions.
            </div>
          </div>
          {/* ── SECTION 1 ── */}
          <div className="policy-section" id="acceptance">
            <div className="policy-section-header">
              <div className="policy-section-num">01</div>
              <h2>Acceptance of Terms</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                These Terms of Service ("Terms") constitute a legally binding agreement between you ("User," "you," or "your") and LoadOps AI ("Company," "we," "us," or "our"), governing your use of the LoadOps AI platform, website, mobile applications, APIs, dashboards, and all associated services (collectively, the "Platform").
              </p>
              <p className="policy-p">
                By clicking "I Agree," creating an account, signing up, logging in, or otherwise accessing or using any part of the Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms and our <a href="/privacy-policy">Privacy Policy</a>, which is incorporated herein by reference.
              </p>
              <div className="policy-highlight blue">
                <div className="policy-highlight-text">
                  These Terms apply to all users of the Platform, including Carriers, Brokers, Dispatchers, and any other individuals or entities who access or use LoadOps AI in any capacity.
                </div>
              </div>
            </div>
          </div>
          {/* ── SECTION 2 ── */}
          <div className="policy-section" id="eligibility">
            <div className="policy-section-header">
              <div className="policy-section-num">02</div>
              <h2>Eligibility</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">To use LoadOps AI, you must meet all of the following eligibility requirements:</p>
              <div className="policy-check-list">
                {[
                  "Be at least 18 years of age or the age of majority in your jurisdiction, whichever is greater.",
                  "Have the legal capacity and authority to enter into binding contracts.",
                  "Be a resident of, or operate a business legally registered in, the United States.",
                  "Not be barred from using the Platform under any applicable law.",
                  "Not have had a previous LoadOps AI account terminated for violation of these Terms.",
                  "Possess or represent a business with valid operating authority as required by FMCSA regulations (for Carriers and Brokers).",
                  "Provide accurate, current, and complete information during registration and maintain it thereafter.",
                ].map((item, i) => <div key={i} className="policy-check-item">{item}</div>)}
              </div>
              <div className="policy-highlight amber">
                <div className="policy-highlight-text">
                  By using the Platform, you represent and warrant that you meet all eligibility requirements. LoadOps AI reserves the right to verify eligibility at any time and to suspend or terminate accounts that do not meet these requirements.
                </div>
              </div>
            </div>
          </div>
          {/* ── SECTION 3 ── */}
          <div className="policy-section" id="platform">
            <div className="policy-section-header">
              <div className="policy-section-num">03</div>
              <h2>Platform Description</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI is an AI-powered freight technology platform that connects carriers, freight brokers, and dispatchers through intelligent automation, verified load opportunities, and smart load booking systems. The Platform includes:
              </p>
              <div className="policy-grid-2">
                {[
                  { title: "AI Load Board",        desc: "A live, searchable database of available freight loads posted by verified brokers, with AI-powered filtering and sorting." },
                  { title: "AI Matching Engine",   desc: "An intelligent system that analyzes carrier profiles, equipment, lanes, and availability to surface relevant load opportunities automatically." },
                  { title: "Dispatcher Hub",       desc: "A professional marketplace where dispatchers build portfolios, post loads, and get discovered by carriers based on verified performance." },
                  { title: "Role Dashboards",      desc: "Three dedicated dashboards tailored specifically for Carriers, Brokers, and Dispatchers with role-specific tools and features." },
                  { title: "AI Email Alerts",      desc: "Automated email notifications delivering matched load opportunities directly to carrier and dispatcher inboxes in real-time." },
                  { title: "Chat & Call System",   desc: "Real-time messaging, file sharing, voice notes, and encrypted video/voice calling between platform users." },
                ].map((c, i) => (
                  <div key={i} className="policy-info-card">
                    <div className="policy-info-card-title">{c.title}</div>
                    <div className="policy-info-card-desc">{c.desc}</div>
                  </div>
                ))}
              </div>
              <div className="policy-highlight blue">
                <div className="policy-highlight-text">
                  LoadOps AI is a technology platform and marketplace — not a freight broker, carrier, dispatcher, or logistics provider. We do not take possession of freight, guarantee load availability, or act as a party to any freight transaction between users.
                </div>
              </div>
            </div>
          </div>
          {/* ── SECTION 4 ── */}
          <div className="policy-section" id="accounts">
            <div className="policy-section-header">
              <div className="policy-section-num">04</div>
              <h2>User Roles & Accounts</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">LoadOps AI offers three distinct user roles, each with its own dashboard, tools, and responsibilities:</p>
              <div className="policy-role-grid">
                <div className="policy-role-card carrier">
                  <div className="policy-role-card-title">Carrier</div>
                  <div className="policy-role-card-desc">Owner-operators and trucking companies. Must hold valid MC authority, insurance, and USDOT number. Responsible for all loads booked through the Platform.</div>
                </div>
                <div className="policy-role-card broker">
                  <div className="policy-role-card-title">Broker</div>
                  <div className="policy-role-card-desc">Licensed freight brokers posting loads. Must hold a valid FMCSA broker authority. Responsible for the accuracy of load details and payment terms posted.</div>
                </div>
                <div className="policy-role-card dispatcher">
                  <div className="policy-role-card-title">Dispatcher</div>
                  <div className="policy-role-card-desc">Freight dispatchers managing carrier operations. Responsible for the accuracy of their profile, lane specialties, and load posting information.</div>
                </div>
              </div>
              <p className="policy-p">You are responsible for maintaining the confidentiality of your account credentials. You must immediately notify LoadOps AI of any unauthorized use of your account. You may not share, transfer, or sell your account to any other party. Each user may only maintain one active account per role.</p>
            </div>
          </div>
          {/* ── SECTION 5 ── */}
          <div className="policy-section" id="permitted">
            <div className="policy-section-header">
              <div className="policy-section-num">05</div>
              <h2>Permitted Use</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">Subject to your compliance with these Terms, LoadOps AI grants you a limited, non-exclusive, non-transferable, revocable license to access and use the Platform for your legitimate freight business purposes, including:</p>
              <div className="policy-check-list">
                {[
                  "Searching, filtering, and viewing available freight loads on the load board.",
                  "Submitting booking requests for available loads that match your equipment and qualifications.",
                  "Posting freight loads as a licensed broker with accurate and complete load information.",
                  "Creating and maintaining a professional dispatcher profile with truthful information.",
                  "Communicating with other platform users through the built-in chat and call system.",
                  "Setting up AI load alert preferences to receive relevant freight opportunities.",
                  "Uploading compliance documents including MC authority, insurance, W9, and USDOT certificates.",
                  "Reviewing broker ratings, payment history, and carrier performance data.",
                ].map((item, i) => <div key={i} className="policy-check-item">{item}</div>)}
              </div>
            </div>
          </div>
          {/* ── SECTION 6 ── */}
          <div className="policy-section" id="prohibited">
            <div className="policy-section-header">
              <div className="policy-section-num">06</div>
              <h2>Prohibited Activities</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">The following activities are strictly prohibited on LoadOps AI and may result in immediate account termination, legal action, or referral to law enforcement:</p>
              <div className="policy-cross-list">
                {[
                  "Posting fraudulent, false, or misleading load information, rates, or broker credentials.",
                  "Impersonating another user, company, broker, or FMCSA-regulated entity.",
                  "Using the Platform to solicit carriers or dispatchers for purposes outside of legitimate freight operations.",
                  "Attempting to bypass, circumvent, or disable any security, authentication, or access control features.",
                  "Scraping, crawling, or harvesting data from the Platform using automated tools or bots.",
                  "Transmitting spam, phishing messages, malware, or unsolicited commercial communications through the chat system.",
                  "Using the Platform for any activity that violates FMCSA regulations, DOT rules, or applicable federal or state law.",
                  "Reverse engineering, decompiling, or attempting to access the source code or underlying algorithms of the Platform.",
                  "Reselling, sublicensing, or redistributing Platform access without explicit written permission from LoadOps AI.",
                  "Posting, transmitting, or sharing content that is defamatory, obscene, discriminatory, harassing, or otherwise objectionable.",
                  "Double-brokering loads, re-brokering without authorization, or engaging in freight fraud of any kind.",
                  "Creating multiple accounts to circumvent suspensions, bans, or rating systems.",
                ].map((item, i) => <div key={i} className="policy-cross-item">{item}</div>)}
              </div>
              <div className="policy-highlight red">
                <div className="policy-highlight-text">
                  Freight fraud, double-brokering, identity fraud, or any violation of FMCSA regulations discovered on the Platform will be immediately reported to the appropriate law enforcement and regulatory authorities. LoadOps AI cooperates fully with FMCSA investigations.
                </div>
              </div>
            </div>
          </div>
          {/* ── SECTION 7 ── */}
          <div className="policy-section" id="ai">
            <div className="policy-section-header">
              <div className="policy-section-num">07</div>
              <h2>AI Matching System</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                The LoadOps AI matching engine uses machine learning algorithms to connect loads with carriers and dispatchers. By using the Platform, you acknowledge and agree to the following:
              </p>
              <div className="policy-list">
                {[
                  { label: "No Guarantee of Matches:", text: "The AI matching system provides recommendations based on your profile data but does not guarantee that you will receive loads, find carriers, or be matched with any particular party." },
                  { label: "Accuracy of Profile Data:", text: "The quality of AI matches depends entirely on the accuracy and completeness of your profile. You are solely responsible for keeping your equipment, lanes, and availability current." },
                  { label: "No Employment Relationship:", text: "AI-facilitated connections between dispatchers and carriers, or between brokers and carriers, do not create an employment, agency, joint venture, or partnership relationship with LoadOps AI." },
                  { label: "Email Alert Opt-Out:", text: "AI load alert emails are sent based on your preferences. You may opt out at any time from your dashboard settings. Standard email unsubscribe links are also included in every alert email." },
                  { label: "Algorithm Updates:", text: "LoadOps AI reserves the right to modify, retrain, or replace the AI matching algorithm at any time without notice to improve accuracy, performance, or compliance." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 8 ── */}
          <div className="policy-section" id="loads">
            <div className="policy-section-header">
              <div className="policy-section-num">08</div>
              <h2>Load Posting & Booking</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">LoadOps AI facilitates load postings by brokers and booking requests by carriers. The following terms govern these transactions:</p>
              <div className="policy-list">
                {[
                  { label: "Broker Responsibility:", text: "Brokers are solely responsible for the accuracy of all load details, including pickup/delivery locations, equipment requirements, weight, rates, payment terms, and pickup dates. Posting inaccurate information is a violation of these Terms." },
                  { label: "Carrier Responsibility:", text: "Carriers are solely responsible for verifying load suitability, confirming their equipment meets requirements, holding appropriate insurance, and fulfilling all obligations upon booking." },
                  { label: "No Transaction Guarantee:", text: "Submission of a booking request does not guarantee confirmation of the load. Brokers retain the right to accept or decline booking requests at their discretion." },
                  { label: "Rate Confirmations:", text: "Digital rate confirmations generated through the Platform serve as the primary agreement between broker and carrier. LoadOps AI is not a party to any such agreement." },
                  { label: "Disputes:", text: "Disputes between brokers and carriers regarding load execution, payment, or performance are the sole responsibility of the parties involved. LoadOps AI does not arbitrate or mediate freight disputes but may provide communication records upon lawful request." },
                  { label: "Platform Role:", text: "LoadOps AI acts as a neutral technology marketplace. We do not take title to freight, negotiate rates, or guarantee delivery performance between users." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 9 ── */}
          <div className="policy-section" id="dispatchers">
            <div className="policy-section-header">
              <div className="policy-section-num">09</div>
              <h2>Dispatcher Profiles</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">Dispatchers on LoadOps AI create professional profiles to be discovered by carriers. The following terms apply to dispatcher profile listings:</p>
              <div className="policy-check-list">
                {[
                  "All information in a dispatcher profile — including experience, lanes, truck types, and rates — must be truthful and accurate.",
                  "Dispatchers must not misrepresent their qualifications, load volume, active carrier count, or earnings history.",
                  "Dispatcher profiles are publicly visible to all registered carriers on the Platform.",
                  "Reviews and ratings submitted by carriers about dispatchers must reflect genuine experiences and cannot be manipulated.",
                  "Dispatchers agree that LoadOps AI may display their profile information to facilitate carrier connections.",
                  "Dispatchers who manage carrier accounts must have explicit written authorization from each carrier they represent.",
                  "A carrier-dispatcher relationship established through the Platform does not create employment with LoadOps AI.",
                ].map((item, i) => <div key={i} className="policy-check-item">{item}</div>)}
              </div>
            </div>
          </div>
          {/* ── SECTION 10 ── */}
          <div className="policy-section" id="payments">
            <div className="policy-section-header">
              <div className="policy-section-num">10</div>
              <h2>Payments & Subscriptions</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">Access to certain features of LoadOps AI requires a paid subscription. By subscribing, you agree to the following payment terms:</p>
              <div className="policy-grid-2">
                {[
                  { title: "Billing Cycle",        desc: "Subscriptions are billed monthly or annually in advance. Your billing date is set at the time of initial subscription." },
                  { title: "Auto-Renewal",          desc: "Subscriptions automatically renew at the end of each billing period unless cancelled before the renewal date." },
                  { title: "Refund Policy",         desc: "We offer a 7-day free trial. Payments made after the trial period are non-refundable unless required by applicable law." },
                  { title: "Price Changes",         desc: "We reserve the right to modify subscription pricing. You will be notified at least 30 days before any price increase takes effect." },
                  { title: "Payment Failure",       desc: "If payment fails, your account may be downgraded or suspended. We will attempt to re-charge within 3 days before suspending access." },
                  { title: "Cancellation",          desc: "You may cancel at any time from your account settings. Cancellation takes effect at the end of your current billing period." },
                ].map((c, i) => (
                  <div key={i} className="policy-info-card">
                    <div className="policy-info-card-title">{c.title}</div>
                    <div className="policy-info-card-desc">{c.desc}</div>
                  </div>
                ))}
              </div>
              <p className="policy-p">Freight payments, dispatcher fees, and broker-carrier transactions are separate from LoadOps AI subscription fees and are governed solely by the agreements between the parties involved.</p>
            </div>
          </div>
          {/* ── SECTION 11 ── */}
          <div className="policy-section" id="chat">
            <div className="policy-section-header">
              <div className="policy-section-num">11</div>
              <h2>Communication & Chat</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">The LoadOps AI platform includes real-time chat, file sharing, voice notes, and video/voice calling features. By using these communication tools, you agree that:</p>
              <div className="policy-list">
                {[
                  { label: "Professional Use Only:", text: "All communications through the platform must be professional, freight-related, and compliant with applicable laws. Harassment, threats, discrimination, or solicitation for non-freight purposes is strictly prohibited." },
                  { label: "Message Retention:", text: "Chat messages are stored on our servers for up to 12 months for operational and safety purposes. Voice recordings are deleted within 30 days." },
                  { label: "No Expectation of Privacy:", text: "While messages are encrypted in transit, LoadOps AI may review communications to investigate violations, fraud, or safety concerns. Do not share sensitive financial or personal information through the chat system." },
                  { label: "File Sharing:", text: "Files shared through the platform must be business-related and free of malware, illegal content, or material that infringes intellectual property rights." },
                  { label: "Call Recording:", text: "Video and voice calls through the Platform are not automatically recorded. Any recording of calls must comply with applicable wiretapping and consent laws in your jurisdiction." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 12 ── */}
          <div className="policy-section" id="ip">
            <div className="policy-section-header">
              <div className="policy-section-num">12</div>
              <h2>Intellectual Property</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                The LoadOps AI Platform — including its name, logo, design, source code, algorithms, AI models, dashboards, features, text, graphics, and all related intellectual property — is owned exclusively by LoadOps AI and is protected by applicable copyright, trademark, patent, and trade secret laws.
              </p>
              <div className="policy-list">
                {[
                  { label: "License to You:", text: "We grant you a limited, revocable, non-exclusive, non-transferable license to use the Platform for your legitimate freight business purposes only. No other rights are granted." },
                  { label: "Your Content:", text: "By posting load information, profile content, or other materials on the Platform, you grant LoadOps AI a worldwide, royalty-free license to use, display, and process that content to operate and improve the Platform." },
                  { label: "No Reverse Engineering:", text: "You may not copy, modify, reverse engineer, decompile, disassemble, or attempt to derive source code from any part of the Platform." },
                  { label: "Feedback:", text: "Any feedback, suggestions, or ideas you provide about the Platform may be used by LoadOps AI without compensation or attribution to you." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 13 ── */}
          <div className="policy-section" id="disclaimers">
            <div className="policy-section-header">
              <div className="policy-section-num">13</div>
              <h2>Disclaimers</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-highlight amber">
                <div className="policy-highlight-text">
                  <b>THE PLATFORM IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND.</b> LoadOps AI expressly disclaims all warranties, whether express, implied, or statutory, including but not limited to implied warranties of merchantability, fitness for a particular purpose, and non-infringement.
                </div>
              </div>
              <p className="policy-p">LoadOps AI does not warrant or represent that:</p>
              <div className="policy-cross-list">
                {[
                  "The Platform will be uninterrupted, error-free, secure, or free of viruses or other harmful components.",
                  "Load information posted by brokers is accurate, current, available, or legally compliant.",
                  "Carrier, dispatcher, or broker profiles are accurate, verified, or representative of actual qualifications.",
                  "AI matching results will be suitable, profitable, or optimal for your specific situation.",
                  "Any load will be successfully booked, executed, or paid for as a result of using the Platform.",
                  "The Platform will meet your specific business requirements or expectations.",
                ].map((item, i) => <div key={i} className="policy-cross-item">{item}</div>)}
              </div>
            </div>
          </div>
          {/* ── SECTION 14 ── */}
          <div className="policy-section" id="liability">
            <div className="policy-section-header">
              <div className="policy-section-num">14</div>
              <h2>Limitation of Liability</h2>
            </div>
            <div className="policy-section-body">
              <div className="policy-highlight red">
                <div className="policy-highlight-text">
                  <b>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW,</b> LoadOps AI, its officers, directors, employees, affiliates, agents, and licensors shall not be liable for any indirect, incidental, special, consequential, exemplary, or punitive damages arising from or related to your use of the Platform.
                </div>
              </div>
              <p className="policy-p">This includes, without limitation, damages for:</p>
              <div className="policy-cross-list">
                {[
                  "Loss of revenue, income, profits, or business opportunities.",
                  "Loss of data, loads, bookings, or business relationships.",
                  "Cargo damage, freight loss, or delivery failures resulting from transactions facilitated through the Platform.",
                  "Disputes, fraud, or misconduct by other users of the Platform.",
                  "Platform downtime, technical failures, or interruptions to AI matching services.",
                  "Unauthorized access to your account or data by third parties.",
                ].map((item, i) => <div key={i} className="policy-cross-item">{item}</div>)}
              </div>
              <p className="policy-p">
                In jurisdictions where the exclusion of liability is not permitted, our liability shall be limited to the maximum extent allowed by law. In no event shall LoadOps AI's total aggregate liability exceed the greater of <b>(a) $100 USD</b> or <b>(b) the total amount you paid to LoadOps AI in the 3 months preceding the claim.</b>
              </p>
            </div>
          </div>
          {/* ── SECTION 15 ── */}
          <div className="policy-section" id="indemnity">
            <div className="policy-section-header">
              <div className="policy-section-num">15</div>
              <h2>Indemnification</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                You agree to indemnify, defend, and hold harmless LoadOps AI and its officers, directors, employees, agents, successors, and assigns from and against any and all claims, liabilities, damages, losses, costs, and expenses (including reasonable attorneys' fees) arising out of or relating to:
              </p>
              <div className="policy-list">
                {[
                  { label: "", text: "Your use of or access to the Platform." },
                  { label: "", text: "Your violation of these Terms or any applicable law, regulation, or rule." },
                  { label: "", text: "Your violation of any third-party rights, including intellectual property, privacy, or contractual rights." },
                  { label: "", text: "Any load posting, booking, or freight transaction you conduct through the Platform." },
                  { label: "", text: "Any content, data, or information you submit, post, or transmit through the Platform." },
                  { label: "", text: "Any dispute between you and another user of the Platform." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span>{item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 16 ── */}
          <div className="policy-section" id="termination">
            <div className="policy-section-header">
              <div className="policy-section-num">16</div>
              <h2>Termination</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">Either party may terminate the user relationship at any time:</p>
              <div className="policy-list">
                {[
                  { label: "By You:", text: "You may close your account at any time from your dashboard settings. Account closure takes effect within 24 hours. Termination does not entitle you to a refund of any prepaid subscription fees." },
                  { label: "By LoadOps AI:", text: "We may suspend or terminate your account immediately, without notice, if we determine in our sole discretion that you have violated these Terms, engaged in fraudulent activity, or your continued use poses a risk to other users or the Platform." },
                  { label: "Effect of Termination:", text: "Upon termination, your right to access the Platform ceases immediately. Your data will be handled in accordance with our Privacy Policy and applicable data retention obligations." },
                  { label: "Surviving Provisions:", text: "Sections relating to intellectual property, disclaimers, limitation of liability, indemnification, and governing law shall survive any termination of these Terms." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 17 ── */}
          <div className="policy-section" id="governing">
            <div className="policy-section-header">
              <div className="policy-section-num">17</div>
              <h2>Governing Law & Disputes</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                These Terms shall be governed by and construed in accordance with the laws of the <b>State of Texas, United States of America</b>, without regard to its conflict of law provisions. Any dispute arising from or relating to these Terms or the Platform shall be resolved as follows:
              </p>
              <div className="policy-list">
                {[
                  { label: "Informal Resolution:", text: "Before initiating formal proceedings, both parties agree to attempt good-faith resolution through direct negotiation for a period of 30 days." },
                  { label: "Binding Arbitration:", text: "If informal resolution fails, disputes shall be submitted to binding arbitration administered by the American Arbitration Association (AAA) under its Commercial Arbitration Rules, in Dallas, Texas." },
                  { label: "Class Action Waiver:", text: "YOU AGREE TO WAIVE YOUR RIGHT TO PARTICIPATE IN CLASS ACTION LAWSUITS OR CLASS-WIDE ARBITRATION AGAINST LOADOPS AI. All disputes must be brought in your individual capacity only." },
                  { label: "Exception:", text: "Either party may seek emergency injunctive or equitable relief from a court of competent jurisdiction in Dallas County, Texas to prevent irreparable harm, without waiving the right to arbitration." },
                ].map((item, i) => (
                  <div key={i} className="policy-list-item"><span><b>{item.label}</b> {item.text}</span></div>
                ))}
              </div>
            </div>
          </div>
          {/* ── SECTION 18 ── */}
          <div className="policy-section" id="changes">
            <div className="policy-section-header">
              <div className="policy-section-num">18</div>
              <h2>Changes to Terms</h2>
            </div>
            <div className="policy-section-body">
              <p className="policy-p">
                LoadOps AI reserves the right to modify these Terms of Service at any time. When we make material changes, we will notify you by:
              </p>
              <div className="policy-check-list">
                {[
                  "Updating the \"Last Updated\" date at the top of this page.",
                  "Sending an email notification to your registered account email address at least 14 days before changes take effect.",
                  "Displaying a prominent notice within your dashboard on next login.",
                  "For material changes affecting payment terms or liability, obtaining renewed consent where required by law.",
                ].map((item, i) => <div key={i} className="policy-check-item">{item}</div>)}
              </div>
              <p className="policy-p">
                Your continued use of the Platform after the effective date of any revised Terms constitutes your binding acceptance of those changes. If you disagree with updated Terms, you must stop using the Platform and close your account before the effective date.
              </p>
              <div className="policy-highlight blue">
                <div className="policy-highlight-text">
                  We recommend bookmarking this page and reviewing it periodically. The most current version of the Terms of Service is always available at <b>loadopsai.com/terms-of-service</b>.
                </div>
              </div>
            </div>
          </div>
          {/* ── SECTION 19: CONTACT ── */}
          <div id="contact" className="policy-contact-card">
            <h2>Questions About These Terms?</h2>
            <p className="policy-contact-sub">
              If you have any questions, concerns, or need clarification about these Terms of Service, please contact our legal team. We aim to respond to all legal inquiries within 5 business days.
            </p>
            <div className="btn-row">
              <a href="mailto:support@loadopsai.co" className="btn">support@loadopsai.co</a>
              <Link className="btn ghost" href="/">Back to Home</Link>
            </div>
          </div>
          {/* FOOTER NOTE */}
          <div className="policy-end">
            LoadOps AI · Terms of Service · Last Updated {lastUpdated} · Effective {effectiveDate}<br />
            By using our platform you agree to be legally bound by these terms. © 2026 LoadOps AI. All rights reserved.
          </div>
        </div>
      </div>
    </main>
  );
}
