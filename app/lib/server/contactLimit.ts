import { createHash } from "node:crypto";
import { adminClient } from "./paidPlan";

// The contact form is open to everyone, so it could be used to flood our inbox and
// use up our email plan. The limits use the same daily counter as calls to Google.
const PER_SENDER_PER_DAY = 5;
const EVERYONE_PER_DAY = 60;

/** The sender's address as our host saw it. Other headers can be made up by the sender. */
function senderAddress(req: Request): string {
  const header = process.env.VERCEL ? "x-real-ip" : "x-nf-client-connection-ip";
  return req.headers.get(header) ?? "unknown";
}

async function take(kind: string, max: number): Promise<boolean> {
  const { data, error } = await adminClient().rpc("take_google_calls", { p_kind: kind, p_count: 1, p_max: max });
  if (error) console.error("Contact messages could not be counted:", error.message);
  return !error && data === true;
}

/** Counts a message. Returns false when this sender, or everyone together, has sent too many today. */
export async function takeContactMessage(req: Request): Promise<boolean> {
  // Keyed with a secret, so the stored text cannot be turned back into an address.
  const sender = createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY} ${senderAddress(req)}`).digest("hex").slice(0, 24);
  return (await take(`contact ${sender}`, PER_SENDER_PER_DAY)) && take("contact", EVERYONE_PER_DAY);
}
