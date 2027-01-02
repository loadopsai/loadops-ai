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

const API = "https://api.gumroad.com/v2";
/** A subscription that gives no more access. "pending_cancellation" is still paid for until its last day. */
const ENDED = ["cancelled", "failed_payment", "fixed_subscription_period_ended"];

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
  ended?: boolean;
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
    over: Boolean(sale.refunded || sale.chargedback || sale.dead || sale.ended),
  };
}

async function ask(path: string, query: Record<string, string> = {}) {
  const token = process.env.GUMROAD_ACCESS_TOKEN;
  if (!token) throw new Error("GUMROAD_ACCESS_TOKEN is not set");
  const res = await fetch(`${API}${path}?${new URLSearchParams({ ...query, access_token: token })}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gumroad answered ${res.status}`);
  return res.json();
}

/** A sale does not always say that its subscription has ended, so the subscription is asked too. */
async function subscriptionEnded(id: string | null): Promise<boolean> {
  if (!id) return false;
  const answer = await ask(`/subscribers/${encodeURIComponent(id)}`);
  return ENDED.includes(answer?.subscriber?.status);
}

/** null when Gumroad does not know the sale. Throws when Gumroad cannot be reached. */
export async function getSale(id: string): Promise<Sale | null> {
  const answer = await ask(`/sales/${encodeURIComponent(id)}`);
  if (!answer?.success || !answer.sale) return null;
  const sale = { ...readSale(answer.sale), id };
  return { ...sale, over: sale.over || await subscriptionEnded(sale.subscriptionId) };
}

/** The biggest purchase that gives this person access now, if any. Payments for the subscription of an ended sale do not count. */
export async function findRunningSale(email: string, ended?: Sale): Promise<Sale | null> {
  const answer = await ask("/sales", { email });
  if (!answer?.success) throw new Error("Gumroad could not list sales");
  const sales: Sale[] = (answer.sales ?? []).map(readSale);
  const others = sales.filter((sale) => sale.id && sale.plan && !sale.over && sale.email === email
    && (!ended || (sale.id !== ended.id && (!sale.subscriptionId || sale.subscriptionId !== ended.subscriptionId))))
    .sort((a, b) => planRank(b.plan) - planRank(a.plan));
  const asked = new Set<string>();
  for (const { id, subscriptionId } of others) {
    // Every payment for one subscription gives the same answer.
    if (asked.has(subscriptionId ?? id)) continue;
    asked.add(subscriptionId ?? id);
    const sale = await getSale(id);
    if (sale && !sale.over) return sale;
  }
  return null;
}
