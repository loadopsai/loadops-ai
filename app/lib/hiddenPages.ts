// Pages that are switched off while the site sells only the route planner.
// The code is still in the project. To bring a page back, delete its line here.
export const HIDDEN_PAGES: Record<string, string> = {
  "/platform": "/route-planner",
  "/ai-matching": "/",
  "/ai-alerts": "/",
  "/ai-email-matching": "/",
  "/carrier-tools": "/",
  "/broker-tools": "/",
  "/dispatcher-hub": "/",
  "/dispatchers": "/",
  "/chat": "/",
  "/call": "/",
  "/dashboard/:role": "/route-planner",
  "/assistance": "/help-center",
  "/Talk-to-us": "/contact-us",
};
