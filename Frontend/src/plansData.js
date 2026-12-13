// Plans used by PaymentDetails. Frontend display data only.
const list = [
  {
    id: "basic",
    key: "basic",
    name: "Basic Plan",
    title: "Basic Plan",
    price: 1000,
    priceLabel: "Rs. 1,000",
    unit: "Ad",
    period: "Ad",
    features: ["7 days", "Featured Listing"],
  },
  {
    id: "monthly",
    key: "monthly",
    name: "Monthly Plan",
    title: "Monthly Plan",
    price: 5000,
    priceLabel: "Rs. 5,000",
    unit: "month",
    period: "month",
    features: ["Up to 10 listings", "Featured Listing", "Priority Support"],
  },
];

// Works whether the page uses plans[planKey], plans.basic, or plans.find/map
export const plans = Object.assign([...list], { basic: list[0], monthly: list[1] });
export default plans;