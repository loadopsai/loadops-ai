import type { Metadata } from "next";
import Link from "next/link";
import Policy, { Items, Support } from "@/app/component/site/Policy";
import { TRIAL_DAYS, TRIAL_TRIPS } from "@/app/lib/plans";

export const metadata: Metadata = { title: "Refund Policy", description: "How payments, cancelling and refunds work at LoadOps AI." };

export default function RefundPolicy() {
  return (
    <Policy
      title={<>Refund <em>Policy</em></>}
      intro="How payments, cancelling and refunds work."
      summary={<>Plan {TRIAL_TRIPS} trips free in your first {TRIAL_DAYS} days before you pay. You can cancel at any time. Payments are not refundable, except in the cases listed below.</>}
      sections={[
        { id: "trial", title: "Free trial", body: <p>Every new account gets {TRIAL_TRIPS} free trips to use in the first {TRIAL_DAYS} days. We do not ask for a card, so nothing is charged when the trial ends. The planner locks until you choose a plan.</p> },
        { id: "payments", title: "Payments", body: (
          <>
            <p>Gumroad sells our plans and takes your payment. Plans are paid in advance and renew by themselves, each month or each year, until you cancel. The price is on our <Link href="/pricing">pricing page</Link>. Gumroad may add sales tax and will email your receipt.</p>
          </>
        ) },
        { id: "cancel", title: "How to cancel", body: (
          <>
            <Items>{[
              <>Open your latest Gumroad receipt, choose <b>Manage membership</b>, then <b>Cancel membership</b>.</>,
              <>Or email <Support /> from the address on your account and we will help you.</>,
            ]}</Items>
            <p>Cancelling stops future payments. You keep the planner until the end of the time you paid for. Cancelling does not refund a payment you already made.</p>
          </>
        ) },
        { id: "refunds", title: "When we give a refund", body: (
          <>
            <p>We refund a payment when:</p>
            <Items>{[
              "You were charged twice for the same plan.",
              "You were charged the wrong amount.",
              "You were charged after you cancelled.",
              "Someone used your payment details without your permission.",
              "A fault on our side stopped you from using the planner for a long time.",
            ]}</Items>
            <p>We do not refund time you did not use, or a plan you forgot to cancel. If the law where you live gives you more refund rights, you keep those rights.</p>
          </>
        ) },
        { id: "ask", title: "How to ask", body: <p>Email <Support /> within 7 days of the payment. Use the email address you paid with and tell us what went wrong. An approved refund goes back to the way you paid. It usually takes 5 to 10 business days to show, depending on your bank. Gumroad also handles refund requests and payment disputes under its own <a href="https://gumroad.com/terms" target="_blank" rel="noopener noreferrer">terms</a>.</p> },
        { id: "after", title: "After a refund", body: <p>Your paid plan ends when the refund is made. Please write to us before you open a dispute with your bank. It is often quicker, and an open dispute can delay a refund.</p> },
      ]}
    />
  );
}
