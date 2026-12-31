/** Planned provider pricing. Checkout for these does not exist yet, so every
 *  button collects interest through the contact form instead of taking payment. */
export const BOOSTS = [
  { id: "week", label: "1 Week", price: 1500 },
  { id: "month", label: "1 Month", price: 4500 },
  { id: "year", label: "1 Year", price: 25000 },
] as const;

export const PLANS = [
  { id: "free", name: "Free Account", price: 0, per: "month", note: "", features: ["Standard search and map listing", "Live Feed posts", "Bookings, messages and reviews", "Online payments via PayHere"] },
  { id: "pro", name: "Needlyy Pro", price: 4500, per: "month", note: "", features: ["Everything in Free", "Priority ranking in search and map", "5 Feed Boost credits a month", "Monthly analytics summary"] },
  { id: "annual", name: "Pro Annual", price: 45000, per: "year", note: "Rs. 3,750 a month, 2 months free", features: ["Everything in Needlyy Pro", "Category spotlight placement", "10 Feed Boost credits a month", "Featured map pin", "Dedicated account support"] },
] as const;
