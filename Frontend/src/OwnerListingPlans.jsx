import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiCreditCard, FiCheck, FiRefreshCw } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import FreeListingPopup from "./FreeListingPopup.jsx";
import { ownerPlanApi } from "./api.js";
import {
  getPlanState,
  daysLeft,
  selectDemoPlan,
} from "./ownerPlan.js";

const PAYMENT_PATH = "/owner-payment";
const BILLING_PATH = "/owner-billing";

function useTestPath() {
  const { pathname } = useLocation();
  const testing = pathname.startsWith("/test-");
  return (path) => (testing ? "/test-" + path.slice(1) : path);
}

function buildDemoSummary() {
  const state = getPlanState();
  const left = daysLeft(state);
  const hasMonthly = state.plan === "monthly" && state.endsAt && new Date(state.endsAt).getTime() > Date.now();
  return {
    freeListingUsed: Boolean(state.freeUsed),
    selectedPlan: state.plan === "monthly" ? "monthly" : "basic",
    planLabel: state.plan === "monthly" ? "Monthly Plan" : "Basic Plan",
    autoRenew: Boolean(state.autoRenew),
    activeSubscription: hasMonthly
      ? {
          endDate: state.endsAt,
          daysLeft: left ?? 30,
          autoRenew: Boolean(state.autoRenew),
          status: "active",
        }
      : null,
    plans: {
      basic: {
        key: "basic",
        name: "Basic Plan",
        price: 1500,
        unit: "Ad",
        durationDays: 7,
        features: [
          "Pay per listing when creating & publishing (2nd listing onward)",
          "7 days featured placement per listing",
          "First listing is free",
        ],
      },
      monthly: {
        key: "monthly",
        name: "Monthly Plan",
        price: 5000,
        unit: "month",
        durationDays: 30,
        maxListings: 5,
        features: [
          "No per-listing fees while active",
          "Auto-renews monthly until you switch plans",
          "Featured placement & priority support",
        ],
      },
    },
    listings: [
      {
        id: 1,
        title: "Sarasavi Twin Villa",
        type: "Twin Room",
        status: "approved",
        coverage: state.plan === "monthly" ? "Monthly Plan" : "Free Listing",
        validUntil: hasMonthly ? state.endsAt : null,
      },
    ],
  };
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function OwnerListingPlans() {
  const navigate = useNavigate();
  const { pathname, state: routeState } = useLocation();
  const isTesting = import.meta.env.DEV && pathname.startsWith("/test-");
  const testPath = useTestPath();

  const [summary, setSummary] = useState(() =>
    isTesting ? buildDemoSummary() : null
  );
  const [loading, setLoading] = useState(!isTesting);
  const [switching, setSwitching] = useState(false);
  const [notice, setNotice] = useState(routeState?.notice || "");
  const [error, setError] = useState("");
  const [popupDismissed, setPopupDismissed] = useState(false);

  const loadSummary = useCallback(async () => {
    if (isTesting) {
      setSummary(buildDemoSummary());
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await ownerPlanApi.getPlans();
      setSummary(data);
    } catch (err) {
      setError(err.message || "Could not load listing plans.");
    } finally {
      setLoading(false);
    }
  }, [isTesting]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const freeAvailable = Boolean(summary && !summary.freeListingUsed);
  const selectedPlan = summary?.selectedPlan === "monthly" ? "monthly" : "basic";
  const basicConfig = summary?.plans?.basic || {
    key: "basic",
    name: "Basic Plan",
    price: 1500,
    unit: "Ad",
    durationDays: 7,
    features: [
      "Pay per listing when creating & publishing (2nd listing onward)",
      "7 days featured placement per listing",
      "First listing is free",
    ],
  };
  const monthlyConfig = summary?.plans?.monthly || {
    key: "monthly",
    name: "Monthly Plan",
    price: 5000,
    unit: "month",
    durationDays: 30,
    maxListings: 5,
    features: [
      "No per-listing fees while active",
      "Auto-renews monthly until you switch plans",
      "Featured placement & priority support",
    ],
  };

  const activeConfig = selectedPlan === "monthly" ? monthlyConfig : basicConfig;
  const activeSub = summary?.activeSubscription || null;

  async function handleSelectPlan(planKey) {
    setError("");
    setNotice("");

    if (planKey === selectedPlan) return;

    if (isTesting) {
      if (planKey === "monthly") {
        const cur = getPlanState();
        const hasPaidMonthly =
          cur.endsAt && new Date(cur.endsAt).getTime() > Date.now() && cur.credits >= 10;
        if (!hasPaidMonthly) {
          navigate(`${testPath(PAYMENT_PATH)}?plan=monthly`, {
            state: { from: pathname },
          });
          return;
        }
      }
      selectDemoPlan(planKey);
      setSummary(buildDemoSummary());
      setNotice(
        planKey === "monthly"
          ? "Monthly Plan is now active."
          : "Switched to Basic Plan (Pay Per Listing)."
      );
      return;
    }

    setSwitching(true);
    try {
      const res = await ownerPlanApi.selectPlan(planKey);
      if (res.requiresPayment) {
        navigate(`${testPath(PAYMENT_PATH)}?plan=${planKey}`, {
          state: { from: pathname },
        });
        return;
      }
      if (res.summary) {
        setSummary(res.summary);
      } else {
        await loadSummary();
      }
      setNotice(res.message || "Plan updated.");
    } catch (err) {
      setError(err.message || "Could not update your plan.");
    } finally {
      setSwitching(false);
    }
  }

  const listings = summary?.listings || [];

  return (
    <DashboardLayout role="owner">
      <FreeListingPopup
        open={!popupDismissed && freeAvailable}
        onClose={() => setPopupDismissed(true)}
        createPath={testPath("/create-listing")}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        {freeAvailable && (
          <p
            role="status"
            className="rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#14532D]"
          >
            Your first listing is free. From your second listing onward, choose Basic Plan (pay per listing) or Monthly Plan (auto-renews monthly).
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#14532D]"
          >
            {notice}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {error}
          </p>
        )}

        {/* Header (no My Listings button) */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Listing Plans
            </h1>
            <p className="text-xs text-[#43474E]">
              Manage your active plan, billing details, and listing coverage
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
            Loading your listing plan...
          </div>
        ) : (
          <>
            {/* Active plan summary card */}
            <section className="flex flex-col justify-between gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:flex-row md:items-center">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
                    Active Plan
                  </span>
                  {selectedPlan === "monthly" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E0F2FE] px-2.5 py-1 text-xs font-semibold text-[#0369A1]">
                      <FiRefreshCw className="text-[11px]" />
                      {summary?.autoRenew ? "Auto-Renews Monthly" : "Monthly Subscription"}
                    </span>
                  ) : (
                    <span className="text-xs text-[#43474E]">
                      Pay per listing when publishing
                    </span>
                  )}
                  {selectedPlan === "monthly" && activeSub?.endDate && (
                    <span className="text-xs tabular-nums text-[#43474E]">
                      Renews on {formatDate(activeSub.endDate)} ({activeSub.daysLeft} days left)
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-semibold text-[#191C1E]">
                  {activeConfig.name}
                </h2>
                <p className="text-sm text-[#43474E]">
                  {selectedPlan === "monthly"
                    ? "Your Monthly Plan covers publishing listings without per-listing charges and renews automatically each month."
                    : "Your first listing is free. From the second listing onward, you pay per listing when creating and publishing it."}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-6">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-[#43474E]">
                    Current Rate
                  </span>
                  <span className="text-xl font-bold tabular-nums text-[#00152F]">
                    Rs. {Number(activeConfig.price).toLocaleString()}{" "}
                    <span className="text-xs font-normal text-[#43474E]">
                      / {activeConfig.unit}
                    </span>
                  </span>
                </div>
                <Link
                  to={testPath(BILLING_PATH)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#FDBF35] px-5 py-2.5 text-sm font-semibold text-[#412D00] hover:bg-[#F7D878]"
                >
                  <FiCreditCard />
                  Manage Billing
                </Link>
              </div>
            </section>

            {/* Choose Your Plan */}
            <section className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-semibold text-[#191C1E]">
                  Choose Your Plan
                </h2>
                <p className="text-xs text-[#43474E]">
                  Switch between Basic Plan (pay per listing) and Monthly Plan (auto-renewing subscription) anytime.
                </p>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
                {/* Basic Plan Card */}
                <article
                  className={`flex h-full flex-col gap-6 rounded-2xl bg-white p-8 shadow-sm ${
                    selectedPlan === "basic"
                      ? "border-2 border-[#00152F]"
                      : "border border-[#C4C6CF]/60"
                  }`}
                >
                  <div className="flex flex-col gap-2 border-b border-[#C4C6CF]/40 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-semibold text-[#191C1E]">
                        {basicConfig.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          selectedPlan === "basic"
                            ? "bg-[#FDBF35] text-[#412D00]"
                            : "bg-[#F2F4F7] text-[#43474E]"
                        }`}
                      >
                        {selectedPlan === "basic" ? "Current Plan" : "Pay Per Listing"}
                      </span>
                    </div>
                    <p className="text-4xl font-bold tabular-nums text-[#00152F]">
                      Rs. {Number(basicConfig.price).toLocaleString()}{" "}
                      <span className="text-sm font-normal text-[#43474E]">
                        / {basicConfig.unit}
                      </span>
                    </p>
                  </div>

                  <ul className="flex flex-col gap-3 text-sm text-[#191C1E]">
                    {basicConfig.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] text-[#00152F]">
                          <FiCheck className="text-xs" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  {selectedPlan === "basic" ? (
                    <div className="mt-auto w-full rounded-full bg-[#F2F4F7] py-2.5 text-center text-sm font-semibold text-[#00152F]">
                      Active — Pay Per Listing
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={switching}
                      onClick={() => handleSelectPlan("basic")}
                      className="mt-auto w-full rounded-full border border-[#C4C6CF] bg-white py-2.5 text-center text-sm font-semibold text-[#00152F] transition hover:bg-[#F2F4F7] disabled:opacity-60"
                    >
                      {switching ? "Updating..." : "Switch to Basic Plan"}
                    </button>
                  )}
                </article>

                {/* Monthly Plan Card */}
                <article
                  className={`flex h-full flex-col gap-6 rounded-2xl bg-white p-8 shadow-sm ${
                    selectedPlan === "monthly"
                      ? "border-2 border-[#00152F]"
                      : "border border-[#C4C6CF]/60"
                  }`}
                >
                  <div className="flex flex-col gap-2 border-b border-[#C4C6CF]/40 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-semibold text-[#191C1E]">
                        {monthlyConfig.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          selectedPlan === "monthly"
                            ? "bg-[#FDBF35] text-[#412D00]"
                            : "bg-[#F2F4F7] text-[#43474E]"
                        }`}
                      >
                        {selectedPlan === "monthly"
                          ? "Current Plan"
                          : "Auto-Renews Monthly"}
                      </span>
                    </div>
                    <p className="text-4xl font-bold tabular-nums text-[#00152F]">
                      Rs. {Number(monthlyConfig.price).toLocaleString()}{" "}
                      <span className="text-sm font-normal text-[#43474E]">
                        / {monthlyConfig.unit}
                      </span>
                    </p>
                  </div>

                  <ul className="flex flex-col gap-3 text-sm text-[#191C1E]">
                    {monthlyConfig.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F4F7] text-[#00152F]">
                          <FiCheck className="text-xs" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  {selectedPlan === "monthly" ? (
                    <div className="mt-auto w-full rounded-full bg-[#00152F] py-2.5 text-center text-sm font-semibold text-white">
                      Active — Auto-Renews Monthly
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={switching}
                      onClick={() => handleSelectPlan("monthly")}
                      className="mt-auto w-full rounded-full bg-[#00152F] py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#0F2A4A] disabled:opacity-60"
                    >
                      {switching ? "Processing..." : "Select Monthly Plan"}
                    </button>
                  )}
                </article>
              </div>
            </section>

            {/* Covered properties */}
            <section className="overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-2 border-b border-[#C4C6CF]/40 p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-[#191C1E]">
                    Your Listings &amp; Plan Coverage
                  </h2>
                  <p className="text-xs text-[#43474E]">
                    {selectedPlan === "monthly"
                      ? "Listings published while your Monthly Plan is active require no per-listing payment."
                      : "Your first listing is free. Additional listings on Basic Plan require payment before admin review."}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#00152F]">
                  {listings.length} {listings.length === 1 ? "Listing" : "Listings"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7] text-xs font-semibold text-[#43474E]">
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Coverage</th>
                      <th className="px-4 py-3">Listing Status</th>
                      <th className="px-4 py-3">Valid Until</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C4C6CF]/40 text-sm">
                    {listings.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-[#43474E]">
                          No listings created yet.
                        </td>
                      </tr>
                    ) : (
                      listings.map((p) => {
                        const needsPayment = p.coverage === "Payment Required";
                        return (
                          <tr key={p.id}>
                            <td className="px-4 py-3.5 font-semibold text-[#191C1E]">
                              {p.title || p.type}
                            </td>
                            <td className="px-4 py-3.5 text-[#43474E]">
                              {p.coverage}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                  p.status === "approved"
                                    ? "bg-[#DCFCE7] text-[#14532D]"
                                    : p.status === "pending"
                                    ? "bg-[#FEF3C7] text-[#78350F]"
                                    : "bg-[#F2F4F7] text-[#43474E]"
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs tabular-nums text-[#43474E]">
                              {formatDate(p.validUntil)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {needsPayment ? (
                                <Link
                                  to={`${testPath(PAYMENT_PATH)}?plan=basic&listing=${p.id}`}
                                  className="text-xs font-semibold text-[#00152F] underline"
                                >
                                  Pay &amp; Publish
                                </Link>
                              ) : (
                                <Link
                                  to={testPath(`/edit-listing/${p.id}`)}
                                  className="text-xs font-semibold text-[#00152F] hover:underline"
                                >
                                  Edit Listing
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
