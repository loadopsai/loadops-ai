import { NextResponse } from "next/server";
import { getSale } from "@/app/lib/server/gumroad";
import { settleEndedSale, startPlan } from "@/app/lib/server/paidPlan";

/**
 * Gumroad calls this after every sale and renewal. Anyone could send a fake
 * call, so only the sale number is used and the rest is read from Gumroad.
 * Gumroad tries again later when it gets a 500.
 */
export async function POST(req: Request) {
  const saleId = (await req.formData().catch(() => null))?.get("sale_id");
  if (typeof saleId !== "string" || !saleId) {
    return NextResponse.json({ success: false, error: "Missing sale_id" }, { status: 400 });
  }

  try {
    const sale = await getSale(saleId);
    if (!sale) return NextResponse.json({ success: false, error: "Gumroad does not know this sale" }, { status: 403 });
    if (!sale.plan || !sale.email) {
      console.warn(`Gumroad sale ${saleId} is not for one of our plans`);
      return NextResponse.json({ success: false, error: "Not one of our plans" }, { status: 400 });
    }

    if (sale.over) {
      await settleEndedSale(sale);
      return NextResponse.json({ success: true, action: "ended" });
    }
    await startPlan(sale);
    return NextResponse.json({ success: true, action: "granted", plan: sale.plan });
  } catch (err) {
    console.error("Gumroad call failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ success: false, error: "Could not process this sale" }, { status: 500 });
  }
}
