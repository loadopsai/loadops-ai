import OpenAI from "openai";
import { takeCalls } from "@/app/lib/server/googleCalls";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (typeof message !== "string" || !message.trim() || message.length > 2000) {
      return Response.json({ reply: "Please write a message of up to 2,000 characters." }, { status: 400 });
    }

    if (!(await takeCalls("ai", 1))) {
      return Response.json({ reply: "The assistant has answered a lot of questions today. Please try again tomorrow." }, { status: 429 });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content:
            "You are LoadOps AI Assistant. Help carriers, dispatchers, brokers, and owner operators with freight, logistics, load booking, route planning, DOT, and trucking questions.",
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    return Response.json({
      reply: response.choices[0].message.content,
    });
  } catch (error) {
    console.error("AI chat failed:", error);
    return Response.json({ reply: "The assistant is not available right now. Please try again later." }, { status: 502 });
  }
}
