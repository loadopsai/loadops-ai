import { Resend } from "resend";
import { NextResponse } from "next/server";
import { requireInternalSecret } from "@/app/lib/server/requireInternalSecret";

// Sends any message to any address from alerts@loadopsai.co, so it must never
// be open to the public.
export async function POST(req: Request) {
  const denied = requireInternalSecret(req);
  if (denied) return denied;

  try {
    const { to, subject, message } = await req.json();
    const { data, error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "LoadOps AI <alerts@loadopsai.co>",
      to,
      subject,
      html: `
        <div style="font-family:sans-serif;padding:20px;">
          <h2>LoadOps AI</h2>
          <p>${message}</p>
        </div>
      `,
    });
    if (error) throw error;
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("Email failed:", err);
    return NextResponse.json({ success: false, error: "Email could not be sent" }, { status: 502 });
  }
}
