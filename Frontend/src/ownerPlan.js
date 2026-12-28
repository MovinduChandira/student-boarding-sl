// Frontend demo/localStorage plan helper for /test-* routes.
// Real authenticated owner routes enforce plans and payments on the backend.

const DAY = 24 * 60 * 60 * 1000;

export const PLAN_RULES = {
  basic: { label: "Basic Plan", days: 7, credits: 1 },
  monthly: { label: "Monthly Plan", days: 30, credits: 10 },
};

function ownerKey() {
  try {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    return "ownerPlan:" + (u?.id ?? u?._id ?? u?.email ?? "guest");
  } catch {
    return "ownerPlan:guest";
  }
}

const empty = {
  freeUsed: false,
  plan: "basic",
  endsAt: null,
  credits: 0,
  autoRenew: false,
  billing: {
    name: "Demo Owner",
    email: "owner@boarding.lk",
    phone: "+94 77 123 4567",
    address: "18/A Soratha Mawatha",
    city: "Nugegoda",
    cardBrand: "Visa",
    cardLast4: "4242",
    cardExpiry: "12/28",
    autoRenew: false,
  },
};

export function getPlanState() {
  try {
    const raw = JSON.parse(localStorage.getItem(ownerKey()) || "null") || {};
    return {
      ...empty,
      ...raw,
      plan: raw.plan === "monthly" ? "monthly" : "basic",
      billing: { ...empty.billing, ...(raw.billing || {}) },
    };
  } catch {
    return { ...empty, billing: { ...empty.billing } };
  }
}

function save(state) {
  try {
    localStorage.setItem(ownerKey(), JSON.stringify(state));
  } catch {
    /* storage blocked */
  }
}

export function isPlanActive(s = getPlanState()) {
  if (s.plan === "monthly") {
    return Boolean(s.endsAt && new Date(s.endsAt).getTime() > Date.now());
  }
  return Boolean(s.endsAt && new Date(s.endsAt).getTime() > Date.now() && s.credits > 0);
}

export function daysLeft(s = getPlanState()) {
  if (!s.endsAt) return null;
  return Math.max(0, Math.ceil((new Date(s.endsAt).getTime() - Date.now()) / DAY));
}

export function publishGate() {
  const s = getPlanState();
  if (!s.freeUsed) return "free";
  if (s.plan === "monthly" && s.endsAt && new Date(s.endsAt).getTime() > Date.now()) return "plan";
  if (isPlanActive(s) && s.credits > 0) return "plan";
  return "payment";
}

export function consumePublish(gate) {
  const s = getPlanState();
  if (gate === "free") s.freeUsed = true;
  else if (gate === "plan" && s.plan !== "monthly") s.credits = Math.max(0, s.credits - 1);
  save(s);
}

export function activatePlan(planKey) {
  const rule = PLAN_RULES[planKey];
  if (!rule) return;
  const s = getPlanState();
  s.plan = planKey;
  s.endsAt = new Date(Date.now() + rule.days * DAY).toISOString();
  s.credits = rule.credits;
  s.autoRenew = planKey === "monthly";
  if (s.billing) s.billing.autoRenew = s.autoRenew;
  save(s);
}

export function selectDemoPlan(planKey) {
  const s = getPlanState();
  s.plan = planKey === "monthly" ? "monthly" : "basic";
  if (s.plan === "basic") {
    s.autoRenew = false;
    if (s.billing) s.billing.autoRenew = false;
  } else {
    s.autoRenew = true;
    if (s.billing) s.billing.autoRenew = true;
  }
  save(s);
  return s;
}

export function saveDemoBilling(billing) {
  const s = getPlanState();
  s.billing = { ...s.billing, ...billing };
  if (typeof billing.autoRenew === "boolean") {
    s.autoRenew = billing.autoRenew;
  }
  save(s);
  return s;
}
