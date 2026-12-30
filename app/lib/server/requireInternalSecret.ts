import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/** Compares without giving away, by how long it takes, how much of a guess was right. */
const same = (a: string, b: string) => {
  const [x, y] = [a, b].map((text) => createHash("sha256").update(text).digest());
  return timingSafeEqual(x, y);
};

/**
 * For jobs that only our own servers may start, such as sending email alerts.
 * Callers send INTERNAL_API_SECRET as a bearer token. With no secret set,
 * the endpoint stays off.
 */
export function requireInternalSecret(req: Request): NextResponse | null {
  const secret = process.env.INTERNAL_API_SECRET;
  if (secret && same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return null;
  return NextResponse.json({ success: false, error: "Not allowed" }, { status: 403 });
}
