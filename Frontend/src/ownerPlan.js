// Frontend-only plan memory for owners. NOTHING here talks to the backend.
// It lives in this browser's localStorage, so it is a convenience for the UI
// (popups, banners, redirect to payment). It is NOT a security check:
// the server must enforce real plan rules before this is trusted.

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

const empty = { freeUsed: false, plan: null, endsAt: null, credits: 0 };

export function getPlanState() {
  try {
    return { ...empty, ...(JSON.parse(localStorage.getItem(ownerKey()) || "null") || {}) };
  } catch {
    return { ...empty };
  }
}

function save(state) {
  try {
    localStorage.setItem(ownerKey(), JSON.stringify(state));
  } catch {
    /* storage blocked: UI simply forgets */
  }
}

export function isPlanActive(s = getPlanState()) {
  return Boolean(s.plan && s.endsAt && new Date(s.endsAt).getTime() > Date.now());
}

// Whole days left (rounded up). null when there is no plan.
export function daysLeft(s = getPlanState()) {
  if (!s.plan || !s.endsAt) return null;
  return Math.max(0, Math.ceil((new Date(s.endsAt).getTime() - Date.now()) / DAY));
}

// "free" = first listing, "plan" = covered by a paid plan, "payment" = must pay first
export function publishGate() {
  const s = getPlanState();
  if (!s.freeUsed) return "free";
  if (isPlanActive(s) && s.credits > 0) return "plan";
  return "payment";
}

export function consumePublish(gate) {
  const s = getPlanState();
  if (gate === "free") s.freeUsed = true;
  else if (gate === "plan") s.credits = Math.max(0, s.credits - 1);
  save(s);
}

export function activatePlan(planKey) {
  const rule = PLAN_RULES[planKey];
  if (!rule) return;
  const s = getPlanState();
  s.plan = planKey;
  s.endsAt = new Date(Date.now() + rule.days * DAY).toISOString();
  s.credits = rule.credits;
  save(s);
}