// Talks to Gumroad about sales. The sale fields follow https://gumroad.com/api#sales

// Every product sold, monthly and yearly. The plan names are the ones already
// stored in the database: "basic" is Solo and "pro" is Fleet and dispatcher.
const PRODUCT_PLANS: Record<string, string> = {
  xobcwo: "basic",
  xnfpl: "basic",
  hladv: "pro",
  espzjn: "pro",
  thxap: "enterprise",
  ipjneh: "enterprise",
};

/** Bigger plans have a higher number. */
export const planRank = (plan: string | null) => ["basic", "pro", "enterprise"].indexOf(plan ?? "");

const SALES_URL = "https://api.gumroad.com/v2/sales";

interface GumroadSale {
  id?: string;
  email?: string;
  purchase_email?: string;
  product_permalink?: string;
  subscription_id?: string;
  refunded?: boolean;
  chargedback?: boolean;
  /** True once a subscription gives no more access. A cancelled one stays false until its paid time runs out. */
  dead?: boolean;
}

export interface Sale {
  id: string;
  email: string;
  /** null when the product is not one of ours. */
  plan: string | null;
  subscriptionId: string | null;
  /** Refunded, charged back, or a subscription whose paid time has run out. */
  over: boolean;
}

function readSale(sale: GumroadSale): Sale {
  // Gumroad may give a product as "abc" or as "https://name.gumroad.com/l/abc".
  const product = (sale.product_permalink ?? "").split("?")[0].split("/").filter(Boolean).pop() ?? "";
  return {
    id: String(sale.id ?? ""),
    email: (sale.purchase_email ?? sale.email ?? "").toLowerCase().trim(),
    plan: PRODUCT_PLANS[product] ?? null,
    subscriptionId: sale.subscription_id ?? null,
    over: Boolean(sale.refunded || sale.chargedback || sale.dead),
  };
}

async function ask(path: string, query: Record<string, string> = {}) {
  const token = process.env.GUMROAD_ACCESS_TOKEN;
  if (!token) throw new Error("GUMROAD_ACCESS_TOKEN is not set");
  const res = await fetch(`${SALES_URL}${path}?${new URLSearchParams({ ...query, access_token: token })}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gumroad answered ${res.status}`);
  return res.json();
}

/** null when Gumroad does not know the sale. Throws when Gumroad cannot be reached. */
export async function getSale(id: string): Promise<Sale | null> {
  const answer = await ask(`/${encodeURIComponent(id)}`);
  return answer?.success && answer.sale ? { ...readSale(answer.sale), id } : null;
}

/** The biggest other purchase that still gives this person access, if any. Earlier payments for the same subscription do not count. */
export async function findOtherSale(ended: Sale): Promise<Sale | null> {
  const answer = await ask("", { email: ended.email });
  if (!answer?.success) throw new Error("Gumroad could not list sales");
  const sales: Sale[] = (answer.sales ?? []).map(readSale);
  return sales.filter((sale) => sale.id && sale.plan && !sale.over && sale.email === ended.email
    && (!sale.subscriptionId || sale.subscriptionId !== ended.subscriptionId))
    .sort((a, b) => planRank(b.plan) - planRank(a.plan))[0] ?? null;
}
