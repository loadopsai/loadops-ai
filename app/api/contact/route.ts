import { Resend } from "resend";
import { NextResponse } from "next/server";
import { takeContactMessage } from "@/app/lib/server/contactLimit";

const SUPPORT_EMAIL = "support@loadopsai.co";
const LIMITS = { name: 100, email: 200, message: 5000 };

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = (key: "name" | "email" | "message") =>
    typeof body?.[key] === "string" ? body[key].trim().slice(0, LIMITS[key]) : "";

  const name = text("name").replace(/[\r\n]+/g, " ");
  const email = text("email");
  const message = text("message");

  // Hidden field that people never see. Only bots fill it in.
  if (body?.website) return NextResponse.json({ success: true });

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please add your name, email and message." }, { status: 400 });
  }

  if (!(await takeContactMessage(req))) {
    return NextResponse.json({ error: `Too many messages were sent today. Please email ${SUPPORT_EMAIL} instead.` }, { status: 429 });
  }

  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: "LoadOps AI <alerts@loadopsai.co>",
      to: SUPPORT_EMAIL,
      replyTo: email,
      subject: `Website message from ${name}`,
      text: `${message}\n\n${name}\n${email}`,
    });
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contact message failed:", err);
    return NextResponse.json({ error: "Your message could not be sent." }, { status: 502 });
  }
}
