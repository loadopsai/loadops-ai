// Whether this browser lets the Meta Pixel run. Visitors in Canada are asked first. Everyone can turn it off on the Cookie Policy page.
export type PixelChoice = "yes" | "no";

const CHOICE = "meta-pixel";
const COUNTRY = "visitor-country";
const CHANGED = "meta-pixel-choice";

// Used only when the host does not say which country the visitor is in.
const CANADIAN_CLOCK = /^(Canada\/.+|America\/(Atikokan|Blanc-Sablon|Cambridge_Bay|Coral_Harbour|Creston|Dawson|Dawson_Creek|Edmonton|Fort_Nelson|Glace_Bay|Goose_Bay|Halifax|Inuvik|Iqaluit|Moncton|Montreal|Nipigon|Pangnirtung|Rainy_River|Rankin_Inlet|Regina|Resolute|St_Johns|Swift_Current|Thunder_Bay|Toronto|Vancouver|Whitehorse|Winnipeg|Yellowknife))$/;

export function readChoice(): PixelChoice | null {
  try {
    const saved = localStorage.getItem(CHOICE);
    return saved === "yes" || saved === "no" ? saved : null;
  } catch {
    return null; // The browser blocks storage.
  }
}

/** Saves the answer. A "no" also removes Meta's cookies, and reloads the page if the pixel is already running on it. */
export function saveChoice(choice: PixelChoice) {
  try {
    localStorage.setItem(CHOICE, choice);
  } catch {}
  if (choice === "no") {
    const parts = location.hostname.split(".");
    for (const name of ["_fbp", "_fbc"]) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      for (let i = 0; i < parts.length - 1; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=${parts.slice(i).join(".")}`;
    }
    if (window.fbq) return location.reload();
  }
  window.dispatchEvent(new CustomEvent<PixelChoice>(CHANGED, { detail: choice }));
}

export function onChoice(listen: (choice: PixelChoice) => void) {
  const hear = (e: Event) => listen((e as CustomEvent<PixelChoice>).detail);
  window.addEventListener(CHANGED, hear);
  return () => window.removeEventListener(CHANGED, hear);
}

/** True when the visitor must be asked before the pixel runs. The country is looked up once per visit. */
export async function mustAsk(): Promise<boolean> {
  let country: string | null = null;
  try {
    country = sessionStorage.getItem(COUNTRY);
  } catch {}
  if (!country) {
    try {
      const res = await fetch("/api/visitor-country", { signal: AbortSignal.timeout(4000) });
      country = res.ok ? (await res.json()).country : null;
      if (country) sessionStorage.setItem(COUNTRY, country);
    } catch {}
  }
  return country ? country === "CA" : CANADIAN_CLOCK.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
}
