import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHome, FiCreditCard, FiCheck } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import FreeListingPopup from "./FreeListingPopup.jsx";
import { getPlanState, daysLeft, isPlanActive, PLAN_RULES } from "./ownerPlan.js";

// Route of your existing payment / plan payment page. Change this one line
// if your payment page uses a different path.
const PAYMENT_PATH = "/owner-payment";

// In /test- mode, links stay on the /test- versions of the pages
function useTestPath() {
  const { pathname } = useLocation();
  const testing = pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

// Demo data from the design. There is no plans or billing endpoint in api.js
// yet, so this page is display-only. Replace these with API data when the
// backend has subscriptions, and keep the markup.
const currentPlan = {
  name: "Basic Plan",
  cycle: "7-day ad cycle",
  description: "Your current Basic Plan covers 1 featured ad placement for 7 days.",
  rate: "Rs. 1,000",
  unit: "/ Ad",
  slotsUsed: 1,
  slotsTotal: 1,
};

const plans = [
  {
    id: "basic",
    name: "Basic Plan",
    tag: "Current Plan",
    price: "Rs. 1,000",
    unit: "/ Ad",
    current: true,
    features: ["7 days", "Featured Listing"],
    button: "Renew Basic Plan",
  },
  {
    id: "monthly",
    name: "Monthly Plan",
    tag: "Up to 10 Ads",
    price: "Rs. 5,000",
    unit: "/ month",
    current: false,
    features: ["Up to 10 listings", "Featured Listing", "Priority Support"],
    button: "Upgrade to Monthly Plan",
  },
];

const properties = [
  {
    id: 1,
    title: "Sarasavi Twin Villa",
    placement: "Featured Search Top",
    status: "Featured (Basic Plan)",
    boosted: true,
    until: "Dec 18, 2026",
  },
  {
    id: 2,
    title: "Wijerama Study Wing",
    placement: "Standard Listing",
    status: "Not Boosted",
    boosted: false,
    until: "—",
  },
  {
    id: 3,
    title: "Greenway Student Annex",
    placement: "Standard Listing",
    status: "Not Boosted",
    boosted: false,
    until: "—",
  },
];

export default function OwnerListingPlans() {
  const testPath = useTestPath();
  const planState = getPlanState();
  const freeAvailable = !planState.freeUsed;
  const left = daysLeft(planState);
  const active = isPlanActive(planState);
  const [popupOpen, setPopupOpen] = useState(freeAvailable);
  const payTo = (key) => `${testPath(PAYMENT_PATH)}?plan=${key}`;

  return (
    <DashboardLayout role="owner">
      <FreeListingPopup
        open={popupOpen && freeAvailable}
        onClose={() => setPopupOpen(false)}
        createPath={testPath("/create-listing")}
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        {/* Plan status notice (from this browser's saved plan) */}
        {freeAvailable && (
          <p role="status" className="rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#14532D]">
            Your first listing is free. Create it from Add New Listing, no payment needed.
          </p>
        )}
        {planState.plan && (
          <p
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
              active && left > 2
                ? "border-[#86EFAC] bg-[#DCFCE7] text-[#14532D]"
                : "border-[#FDE68A] bg-[#FEF3C7] text-[#78350F]"
            }`}
          >
            {active
              ? `Your ${PLAN_RULES[planState.plan].label} ends in ${left} day${left === 1 ? "" : "s"}.`
              : `Your ${PLAN_RULES[planState.plan].label} has ended. Renew it to publish more listings.`}
          </p>
        )}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Listing Plans
            </h1>
            <p className="text-xs text-[#43474E]">
              Manage your active subscription and boost your boarding listings
            </p>
          </div>
          <Link
            to={testPath("/my-listings")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#00152F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A]"
          >
            <FiHome />
            My Listings
          </Link>
        </div>

        {/* Active plan summary */}
        <section className="flex flex-col justify-between gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
                Active Plan
              </span>
              <span className="text-xs tabular-nums text-[#43474E]">
                {currentPlan.cycle}
              </span>
            </div>
            <h2 className="text-xl font-semibold text-[#191C1E]">
              {currentPlan.name}
            </h2>
            <p className="text-sm text-[#43474E]">{currentPlan.description}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-6">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-[#43474E]">
                Current Rate
              </span>
              <span className="text-xl font-bold tabular-nums text-[#00152F]">
                {currentPlan.rate}{" "}
                <span className="text-xs font-normal text-[#43474E]">
                  {currentPlan.unit}
                </span>
              </span>
            </div>
            <Link
              to={payTo("basic")}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FDBF35] px-5 py-2.5 text-sm font-semibold text-[#412D00] hover:bg-[#F7D878]"
            >
              <FiCreditCard />
              Manage Billing
            </Link>
          </div>
        </section>

        {/* Available plans */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#191C1E]">
              Choose Your Plan
            </h2>
            <p className="text-xs text-[#43474E]">
              Pick the plan that suits how you advertise your boarding.
            </p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={`flex h-full flex-col gap-6 rounded-2xl bg-white p-8 shadow-sm ${
                  plan.current
                    ? "border-2 border-[#00152F]"
                    : "border border-[#C4C6CF]/60"
                }`}
              >
                <div className="flex flex-col gap-2 border-b border-[#C4C6CF]/40 pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-semibold text-[#191C1E]">
                      {plan.name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        plan.current
                          ? "bg-[#FDBF35] text-[#412D00]"
                          : "bg-[#F2F4F7] text-[#43474E]"
                      }`}
                    >
                      {plan.tag}
                    </span>
                  </div>
                  <p className="text-4xl font-bold tabular-nums text-[#00152F]">
                    {plan.price}{" "}
                    <span className="text-sm font-normal text-[#43474E]">
                      {plan.unit}
                    </span>
                  </p>
                </div>
                <ul className="flex flex-col gap-3 text-sm text-[#191C1E]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] text-[#00152F]">
                        <FiCheck className="text-xs" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to={payTo(plan.id)}
                  className={`mt-auto w-full rounded-full py-2.5 text-center text-sm font-semibold ${
                    plan.current
                      ? "bg-[#00152F] text-white hover:bg-[#0F2A4A]"
                      : "border border-[#C4C6CF] bg-white text-[#00152F] hover:bg-[#F2F4F7]"
                  }`}
                >
                  {plan.button}
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Covered properties */}
        <section className="overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-[#C4C6CF]/40 p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#191C1E]">
                Covered Properties
              </h2>
              <p className="text-xs text-[#43474E]">
                Listings covered under your active Basic Plan (1 featured ad for
                7 days)
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#00152F]">
              {currentPlan.slotsUsed} / {currentPlan.slotsTotal} Ad Slot Used
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7] text-xs font-semibold text-[#43474E]">
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Placement</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Valid Until</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C4C6CF]/40 text-sm">
                {properties.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3.5 font-semibold text-[#191C1E]">
                      {p.title}
                    </td>
                    <td className="px-4 py-3.5 text-[#43474E]">
                      {p.placement}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.boosted
                            ? "bg-[#DCFCE7] text-[#14532D]"
                            : "bg-[#F2F4F7] text-[#43474E]"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-[#43474E]">
                      {p.until}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={
                          p.boosted
                            ? testPath("/my-listings")
                            : payTo("basic")
                        }
                        className="text-xs font-semibold text-[#00152F] hover:underline"
                      >
                        {p.boosted ? "Manage Listing" : "Boost Ad"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}