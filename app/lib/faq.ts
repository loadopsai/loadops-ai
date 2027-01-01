import { REFUND_DAYS, TRIAL_DAYS, TRIAL_TRIPS } from "./plans";

export const FAQ = {
  sources: {
    q: "Where do the numbers come from?",
    a: "Miles, drive time, fuel stops, rest areas and places to eat come from TomTom, and so does traffic. Weather comes from the National Weather Service in the United States and from Environment and Climate Change Canada in Canada. Fuel cost and profit are worked out from the truck costs you enter, so they are estimates.",
  },
  loadBoard: {
    q: "Is this a load board?",
    a: "No. Find loads wherever you do today, then check them here before you say yes.",
  },
  gps: {
    q: "Does it replace my truck GPS?",
    a: "No. Use it to choose and plan the load, then drive with your truck GPS. Routes use the truck size you enter, or a common size if you leave it empty, but road limits can be missing or out of date.",
  },
  refund: {
    q: "Can I get my money back?",
    a: `Yes. If the planner is not for you, email support@loadopsai.co within ${REFUND_DAYS} days of your first payment and we refund it in full. Later payments are refunded only in the cases listed in our Refund Policy.`,
  },
  trialEnd: {
    q: "How does the free trial work?",
    a: `You can plan ${TRIAL_TRIPS} trips in your first ${TRIAL_DAYS} days, with everything in Fleet except the advice written by AI. We do not ask for a card, so nothing is charged when it ends. The planner then locks until you choose a plan, and your trucks and loads stay in your account.`,
  },
};
