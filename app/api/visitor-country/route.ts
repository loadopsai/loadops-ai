import { NextResponse } from "next/server";

type WithNetlify = typeof globalThis & { Netlify?: { context?: { geo?: { country?: { code?: string } } } | null } };

/** The country the visitor is in, as the host sees it. Nothing is saved. null when the host does not say. */
export async function GET(req: Request) {
  const code = (globalThis as WithNetlify).Netlify?.context?.geo?.country?.code ?? req.headers.get("x-country");
  return NextResponse.json({ country: code && /^[a-z]{2}$/i.test(code) ? code.toUpperCase() : null });
}
