const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;

/**
 * The address of a Google map that shows the drive between two places, for use in an iframe.
 * With a key it uses the Maps Embed API, which is free: https://developers.google.com/maps/documentation/embed/usage-and-billing
 * The key is visible to visitors, so limit it in Google Cloud to this website and to the Maps Embed API.
 */
export function routeMapUrl(from: string, to: string): string {
  return KEY
    ? `https://www.google.com/maps/embed/v1/directions?${new URLSearchParams({ key: KEY, origin: from, destination: to, mode: "driving", units: "imperial" })}`
    : `https://www.google.com/maps?${new URLSearchParams({ saddr: from, daddr: to, dirflg: "d", output: "embed" })}`;
}
