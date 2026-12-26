import { NextResponse } from "next/server";

/**
 * For jobs that only our own servers may start, such as sending email alerts.
 * Callers send INTERNAL_API_SECRET as a bearer token. With no secret set,
 * the endpoint stays off.
 */
export function requireInternalSecret(req: Request): NextResponse | null {
  const secret = process.env.INTERNAL_API_SECRET;
  if (secret && req.headers.get("authorization") === `Bearer ${secret}`) return null;
  return NextResponse.json({ success: false, error: "Not allowed" }, { status: 403 });
}
