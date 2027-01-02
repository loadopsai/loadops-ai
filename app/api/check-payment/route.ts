import { NextResponse } from "next/server";
import { startPaidPlan } from "@/app/lib/server/paidPlan";
import { requireLogin } from "@/app/lib/server/requirePlannerAccess";

const WAIT_MS = 10_000;
const MAX_REMEMBERED = 1000;
const answers = new Map<string, { until: number; paid: Promise<boolean> }>();

/**
 * Looks on Gumroad for a plan bought with the caller's own login email, and turns it on.
 * Each person is looked up at most once in ten seconds.
 */
export async function POST(req: Request) {
  const login = await requireLogin(req);
  if (login instanceof NextResponse) return login;
  const { id, email } = login.user;

  let answer = answers.get(id);
  if (!answer || answer.until < Date.now()) {
    answer = { until: Date.now() + WAIT_MS, paid: startPaidPlan(email) };
    if (answers.size >= MAX_REMEMBERED) answers.clear();
    answers.set(id, answer);
  }
  try {
    return NextResponse.json({ paid: await answer.paid });
  } catch (err) {
    console.error("Could not look for a payment:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Your payment could not be checked. Please try again in a minute." }, { status: 502 });
  }
}
