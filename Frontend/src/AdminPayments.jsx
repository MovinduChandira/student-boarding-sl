import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  FiCreditCard,
  FiSearch,
  FiCheckCircle,
  FiRotateCcw,
  FiFileText,
  FiSliders,
  FiRefreshCw,
  FiXCircle,
} from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { adminPaymentsApi } from "./api.js";

const DEMO_DATA = {
  stats: {
    grossRevenue: 5000,
    totalRefunded: 1000,
    netRevenue: 4000,
    successfulCount: 1,
    pendingCount: 0,
    refundedCount: 0,
    activeSubscriptions: 1,
  },
  payments: [
    {
      id: 1,
      txnRef: "DEMO-GATEWAY-TXN-0001",
      amount: 5000,
      currency: "LKR",
      status: "successful",
      initiatedAt: "2026-11-01T04:30:00.000Z",
      confirmedAt: "2026-11-01T04:30:05.000Z",
      planName: "Boarding.lk Monthly Listing Plan",
      planType: "subscription",
      ownerName: "Ruwan Silva",
      ownerEmail: "ruwan.silva@example.com",
      listingTitle: null,
      invoiceNo: "BL-INV-2026-0001",
      refundedAmount: 1000,
      refunds: [
        {
          id: 1,
          amount: 1000,
          reason: "Partial refund issued following an approved cancellation request.",
          ref: "BL-REF-2026-0001",
        },
      ],
    },
  ],
  subscriptions: [
    {
      id: 1,
      ownerName: "Ruwan Silva",
      ownerEmail: "ruwan.silva@example.com",
      planName: "Boarding.lk Monthly Listing Plan",
      price: 5000,
      startDate: "2026-11-01",
      endDate: "2026-12-01",
      status: "active",
      autoRenew: true,
    },
  ],
  pricingPlans: [
    {
      id: 1,
      name: "Boarding.lk Per-Ad Plan",
      planType: "per_ad",
      price: 1500,
      durationDays: 7,
      maxListings: 1,
      isActive: true,
    },
    {
      id: 2,
      name: "Boarding.lk Monthly Listing Plan",
      planType: "subscription",
      price: 5000,
      durationDays: 30,
      maxListings: 5,
      isActive: true,
    },
  ],
};

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const cardCls = "rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm";
const thCls = "px-4 py-3 text-xs font-semibold text-[#43474E]";
const tdCls = "px-4 py-3.5 text-sm text-[#43474E]";

export default function AdminPayments() {
  const { pathname } = useLocation();
  const isTesting = import.meta.env.DEV && pathname.startsWith("/test-");

  const [data, setData] = useState(() => (isTesting ? DEMO_DATA : null));
  const [loading, setLoading] = useState(!isTesting);
  const [busyKey, setBusyKey] = useState(null);
  const [tab, setTab] = useState("payments");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Refund modal/inline panel state
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  // Editable pricing plan drafts
  const [planDrafts, setPlanDrafts] = useState({});

  const loadPayments = useCallback(async () => {
    if (isTesting) {
      setData(DEMO_DATA);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await adminPaymentsApi.getAll();
      setData(res);
      if (Array.isArray(res.pricingPlans)) {
        setPlanDrafts(
          Object.fromEntries(
            res.pricingPlans.map((p) => [
              p.id,
              {
                price: String(p.price),
                durationDays: String(p.durationDays),
                maxListings: String(p.maxListings),
                isActive: Boolean(p.isActive),
              },
            ])
          )
        );
      }
    } catch (err) {
      setError(err.message || "Failed to load payment records.");
    } finally {
      setLoading(false);
    }
  }, [isTesting]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    if (!isTesting || !data?.pricingPlans) return;
    setPlanDrafts(
      Object.fromEntries(
        data.pricingPlans.map((p) => [
          p.id,
          {
            price: String(p.price),
            durationDays: String(p.durationDays),
            maxListings: String(p.maxListings),
            isActive: Boolean(p.isActive),
          },
        ])
      )
    );
  }, [isTesting, data?.pricingPlans]);

  async function handlePaymentAction(paymentId, action) {
    setMessage("");
    setError("");
    if (isTesting) {
      setMessage(`Action '${action}' simulated in demo mode.`);
      return;
    }
    setBusyKey(`pay-${paymentId}`);
    try {
      const res = await adminPaymentsApi.updatePayment(paymentId, action);
      setMessage(res.message || "Payment updated.");
      await loadPayments();
    } catch (err) {
      setError(err.message || "Could not update payment.");
    } finally {
      setBusyKey(null);
    }
  }

  function openRefund(payment) {
    const remaining = Math.max(
      0,
      Number(payment.amount) - Number(payment.refundedAmount || 0)
    );
    setRefundTarget(payment);
    setRefundAmount(remaining > 0 ? String(remaining) : "");
    setRefundReason("");
    setMessage("");
    setError("");
  }

  async function submitRefund(e) {
    e.preventDefault();
    if (!refundTarget) return;
    setMessage("");
    setError("");

    if (isTesting) {
      setMessage("Refund simulated in demo mode.");
      setRefundTarget(null);
      return;
    }

    setBusyKey(`refund-${refundTarget.id}`);
    try {
      const res = await adminPaymentsApi.refund(
        refundTarget.id,
        Number(refundAmount),
        refundReason.trim()
      );
      setMessage(res.message || "Refund processed.");
      setRefundTarget(null);
      await loadPayments();
    } catch (err) {
      setError(err.message || "Could not process refund.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSubscriptionUpdate(sub, changes) {
    setMessage("");
    setError("");
    if (isTesting) {
      setMessage("Subscription update simulated in demo mode.");
      return;
    }
    setBusyKey(`sub-${sub.id}`);
    try {
      const res = await adminPaymentsApi.updateSubscription(sub.id, changes);
      setMessage(res.message || "Subscription updated.");
      await loadPayments();
    } catch (err) {
      setError(err.message || "Could not update subscription.");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSavePlan(planId) {
    const draft = planDrafts[planId];
    if (!draft) return;
    setMessage("");
    setError("");

    if (isTesting) {
      setMessage("Pricing plan update simulated in demo mode.");
      return;
    }

    setBusyKey(`plan-${planId}`);
    try {
      const res = await adminPaymentsApi.updatePlan(planId, {
        price: Number(draft.price),
        durationDays: Number(draft.durationDays),
        maxListings: Number(draft.maxListings),
        isActive: Boolean(draft.isActive),
      });
      setMessage(res.message || "Pricing plan updated.");
      await loadPayments();
    } catch (err) {
      setError(err.message || "Could not update pricing plan.");
    } finally {
      setBusyKey(null);
    }
  }

  const stats = data?.stats || {
    grossRevenue: 0,
    totalRefunded: 0,
    netRevenue: 0,
    successfulCount: 0,
    pendingCount: 0,
    refundedCount: 0,
    activeSubscriptions: 0,
  };

  const q = query.trim().toLowerCase();
  const visiblePayments = (data?.payments || []).filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (planFilter !== "all" && p.planType !== planFilter) return false;
    if (!q) return true;
    return `${p.id} ${p.txnRef || ""} ${p.invoiceNo || ""} ${p.ownerName || ""} ${p.ownerEmail || ""} ${p.listingTitle || ""}`
      .toLowerCase()
      .includes(q);
  });

  const subscriptions = data?.subscriptions || [];
  const pricingPlans = data?.pricingPlans || [];

  return (
    <DashboardLayout role="admin">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191C1E]">
              <FiCreditCard className="text-[#00152F]" />
              Payments &amp; Billing Management
            </h1>
            <p className="text-xs text-[#43474E]">
              Manage owner plan payments, invoices, refunds, active subscriptions, and pricing plans
            </p>
          </div>
        </div>

        {isTesting && (
          <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 text-sm font-semibold text-[#78350F]">
            Frontend demonstration mode — sample payment records shown.
          </div>
        )}

        {/* Summary KPI cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`${cardCls} p-5`}>
            <p className="text-xs font-semibold text-[#43474E]">Net Revenue</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#00152F]">
              Rs. {Number(stats.netRevenue || 0).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#43474E]">
              Gross Rs. {Number(stats.grossRevenue || 0).toLocaleString()} · Refunded Rs.{" "}
              {Number(stats.totalRefunded || 0).toLocaleString()}
            </p>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="text-xs font-semibold text-[#43474E]">Successful Payments</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#14532D]">
              {stats.successfulCount}
            </p>
            <p className="mt-1 text-xs text-[#43474E]">
              {stats.refundedCount} fully refunded
            </p>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="text-xs font-semibold text-[#43474E]">Pending Payments</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#78350F]">
              {stats.pendingCount}
            </p>
            <p className="mt-1 text-xs text-[#43474E]">Awaiting confirmation</p>
          </div>

          <div className={`${cardCls} p-5`}>
            <p className="text-xs font-semibold text-[#43474E]">Active Monthly Plans</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#00152F]">
              {stats.activeSubscriptions}
            </p>
            <p className="mt-1 text-xs text-[#43474E]">Auto-renewing subscriptions</p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "payments", label: "Payments & Invoices", icon: FiCreditCard },
            { id: "subscriptions", label: "Monthly Subscriptions", icon: FiRefreshCw },
            { id: "plans", label: "Pricing Plan Config", icon: FiSliders },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setMessage("");
                setError("");
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === id
                  ? "bg-[#00152F] text-white"
                  : "border border-[#C4C6CF] bg-white text-[#191C1E] hover:bg-[#F2F4F7]"
              }`}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>

        {message && (
          <p
            role="status"
            className="rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#14532D]"
          >
            {message}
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

        {/* Refund Dialog / Inline Panel */}
        {refundTarget && (
          <form
            onSubmit={submitRefund}
            className={`${cardCls} border-[#FDBF35] bg-[#FFFBEB] p-6`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#191C1E]">
                Process Refund — {refundTarget.txnRef || `#PAY-${refundTarget.id}`} ({refundTarget.ownerName})
              </h2>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="text-xs font-semibold text-[#43474E] hover:text-[#191C1E]"
              >
                Cancel
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#191C1E]">
                Refund Amount (Rs.)
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={Math.max(
                    1,
                    Number(refundTarget.amount) - Number(refundTarget.refundedAmount || 0)
                  )}
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm text-[#191C1E]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#191C1E] sm:col-span-2">
                Refund Reason
                <input
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Duplicate payment or approved cancellation"
                  className="rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm text-[#191C1E]"
                />
              </label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="submit"
                disabled={busyKey === `refund-${refundTarget.id}`}
                className="rounded-lg bg-[#00152F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
              >
                {busyKey === `refund-${refundTarget.id}` ? "Processing..." : "Confirm Refund"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className={`${cardCls} p-8 text-center text-sm text-[#43474E]`}>
            Loading payment records...
          </div>
        ) : (
          <>
            {tab === "payments" && (
              <section className={`${cardCls} overflow-hidden`}>
                <div className="flex flex-wrap items-center gap-3 border-b border-[#C4C6CF]/40 p-5">
                  <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm">
                    <FiSearch className="text-[#43474E]" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search by owner, email, txn ref, invoice, or listing..."
                      className="w-full outline-none"
                    />
                  </label>
                  <select
                    aria-label="Filter by payment status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm font-semibold text-[#191C1E]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="successful">Successful</option>
                    <option value="pending">Pending</option>
                    <option value="refunded">Refunded</option>
                    <option value="failed">Failed</option>
                  </select>
                  <select
                    aria-label="Filter by plan type"
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value)}
                    className="rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-sm font-semibold text-[#191C1E]"
                  >
                    <option value="all">All Plans</option>
                    <option value="per_ad">Basic (Per Listing)</option>
                    <option value="subscription">Monthly Subscription</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7]">
                        <th className={thCls}>Transaction &amp; Invoice</th>
                        <th className={thCls}>Owner</th>
                        <th className={thCls}>Plan / Listing</th>
                        <th className={thCls}>Amount</th>
                        <th className={thCls}>Status</th>
                        <th className={thCls}>Date</th>
                        <th className={`${thCls} text-right`}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6CF]/40">
                      {visiblePayments.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#43474E]">
                            No payments match your filters.
                          </td>
                        </tr>
                      ) : (
                        visiblePayments.map((pay) => {
                          const remainingRefundable =
                            Number(pay.amount) - Number(pay.refundedAmount || 0);
                          const busy = busyKey === `pay-${pay.id}`;
                          return (
                            <tr key={pay.id}>
                              <td className={tdCls}>
                                <div className="font-semibold text-[#191C1E]">
                                  {pay.txnRef || `#PAY-${pay.id}`}
                                </div>
                                <div className="text-xs text-[#43474E]">
                                  {pay.invoiceNo ? `Invoice: ${pay.invoiceNo}` : "No invoice issued"}
                                </div>
                              </td>
                              <td className={tdCls}>
                                <div className="font-semibold text-[#191C1E]">
                                  {pay.ownerName}
                                </div>
                                <div className="text-xs text-[#43474E]">{pay.ownerEmail}</div>
                              </td>
                              <td className={tdCls}>
                                <div>{pay.planName}</div>
                                {pay.listingTitle && (
                                  <div className="text-xs text-[#43474E]">
                                    Listing: {pay.listingTitle}
                                  </div>
                                )}
                              </td>
                              <td className={`${tdCls} font-semibold tabular-nums text-[#00152F]`}>
                                <div>
                                  {pay.currency} {Number(pay.amount).toLocaleString()}
                                </div>
                                {pay.refundedAmount > 0 && (
                                  <div className="text-xs font-normal text-[#93000A]">
                                    Refunded: Rs. {Number(pay.refundedAmount).toLocaleString()}
                                  </div>
                                )}
                              </td>
                              <td className={tdCls}>
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                    pay.status === "successful"
                                      ? "bg-[#DCFCE7] text-[#14532D]"
                                      : pay.status === "refunded"
                                      ? "bg-[#E0F2FE] text-[#0369A1]"
                                      : pay.status === "failed"
                                      ? "bg-[#FFDAD6] text-[#93000A]"
                                      : "bg-[#FEF3C7] text-[#78350F]"
                                  }`}
                                >
                                  {pay.status}
                                </span>
                              </td>
                              <td className={`${tdCls} text-xs tabular-nums`}>
                                {formatDate(pay.confirmedAt || pay.initiatedAt)}
                              </td>
                              <td className={`${tdCls} text-right`}>
                                <div className="flex flex-wrap justify-end gap-2">
                                  {pay.status === "pending" && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handlePaymentAction(pay.id, "confirm")}
                                        className="inline-flex items-center gap-1 rounded bg-[#00152F] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-50"
                                      >
                                        <FiCheckCircle />
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handlePaymentAction(pay.id, "fail")}
                                        className="inline-flex items-center gap-1 rounded border border-[#C4C6CF] px-2.5 py-1 text-xs font-semibold text-[#93000A] hover:bg-red-50 disabled:opacity-50"
                                      >
                                        <FiXCircle />
                                        Fail
                                      </button>
                                    </>
                                  )}
                                  {pay.status === "successful" && !pay.invoiceNo && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handlePaymentAction(pay.id, "issue_invoice")}
                                      className="inline-flex items-center gap-1 rounded border border-[#C4C6CF] px-2.5 py-1 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7] disabled:opacity-50"
                                    >
                                      <FiFileText />
                                      Issue Invoice
                                    </button>
                                  )}
                                  {pay.status === "successful" && remainingRefundable > 0 && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => openRefund(pay)}
                                      className="inline-flex items-center gap-1 rounded bg-[#FDBF35] px-2.5 py-1 text-xs font-semibold text-[#412D00] hover:bg-[#F7D878] disabled:opacity-50"
                                    >
                                      <FiRotateCcw />
                                      Refund
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === "subscriptions" && (
              <section className={`${cardCls} overflow-hidden`}>
                <div className="border-b border-[#C4C6CF]/40 p-5">
                  <h2 className="text-base font-semibold text-[#191C1E]">
                    Owner Monthly Subscriptions
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7]">
                        <th className={thCls}>Owner</th>
                        <th className={thCls}>Plan</th>
                        <th className={thCls}>Period</th>
                        <th className={thCls}>Auto-Renew</th>
                        <th className={thCls}>Status</th>
                        <th className={`${thCls} text-right`}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C4C6CF]/40">
                      {subscriptions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#43474E]">
                            No monthly subscriptions found.
                          </td>
                        </tr>
                      ) : (
                        subscriptions.map((sub) => {
                          const busy = busyKey === `sub-${sub.id}`;
                          return (
                            <tr key={sub.id}>
                              <td className={tdCls}>
                                <div className="font-semibold text-[#191C1E]">
                                  {sub.ownerName}
                                </div>
                                <div className="text-xs text-[#43474E]">{sub.ownerEmail}</div>
                              </td>
                              <td className={tdCls}>
                                <div>{sub.planName}</div>
                                <div className="text-xs font-semibold text-[#00152F]">
                                  Rs. {Number(sub.price).toLocaleString()} / month
                                </div>
                              </td>
                              <td className={`${tdCls} text-xs tabular-nums`}>
                                {formatDate(sub.startDate)} → {formatDate(sub.endDate)}
                              </td>
                              <td className={tdCls}>
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    sub.autoRenew
                                      ? "bg-[#DCFCE7] text-[#14532D]"
                                      : "bg-[#F2F4F7] text-[#43474E]"
                                  }`}
                                >
                                  {sub.autoRenew ? "Enabled" : "Off"}
                                </span>
                              </td>
                              <td className={tdCls}>
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                    sub.status === "active"
                                      ? "bg-[#DCFCE7] text-[#14532D]"
                                      : "bg-[#F2F4F7] text-[#43474E]"
                                  }`}
                                >
                                  {sub.status}
                                </span>
                              </td>
                              <td className={`${tdCls} text-right`}>
                                <div className="flex flex-wrap justify-end gap-2">
                                  {sub.status === "active" && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          handleSubscriptionUpdate(sub, {
                                            autoRenew: !sub.autoRenew,
                                          })
                                        }
                                        className="rounded border border-[#C4C6CF] px-2.5 py-1 text-xs font-semibold text-[#00152F] hover:bg-[#F2F4F7]"
                                      >
                                        {sub.autoRenew ? "Disable Auto-Renew" : "Enable Auto-Renew"}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          handleSubscriptionUpdate(sub, { status: "cancelled" })
                                        }
                                        className="rounded bg-[#FFDAD6] px-2.5 py-1 text-xs font-semibold text-[#93000A] hover:bg-red-200"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  )}
                                  {sub.status !== "active" && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        handleSubscriptionUpdate(sub, {
                                          status: "active",
                                          autoRenew: true,
                                        })
                                      }
                                      className="rounded bg-[#00152F] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0F2A4A]"
                                    >
                                      Reactivate
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === "plans" && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {pricingPlans.map((plan) => {
                  const draft = planDrafts[plan.id] || {
                    price: String(plan.price),
                    durationDays: String(plan.durationDays),
                    maxListings: String(plan.maxListings),
                    isActive: Boolean(plan.isActive),
                  };
                  const busy = busyKey === `plan-${plan.id}`;
                  return (
                    <article key={plan.id} className={`${cardCls} flex flex-col gap-4 p-6`}>
                      <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 pb-3">
                        <div>
                          <h3 className="text-lg font-semibold text-[#191C1E]">
                            {plan.name}
                          </h3>
                          <p className="text-xs text-[#43474E]">
                            Type: {plan.planType === "subscription" ? "Monthly Auto-Renew" : "Pay Per Listing"}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#F2F4F7] px-2.5 py-1 text-xs font-semibold text-[#00152F]">
                          Plan #{plan.id}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="flex flex-col gap-1 text-xs font-semibold text-[#191C1E]">
                          Price (Rs.)
                          <input
                            type="number"
                            min="1"
                            value={draft.price}
                            onChange={(e) =>
                              setPlanDrafts((p) => ({
                                ...p,
                                [plan.id]: { ...draft, price: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-[#C4C6CF] px-3 py-2 text-sm tabular-nums"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-semibold text-[#191C1E]">
                          Duration (Days)
                          <input
                            type="number"
                            min="1"
                            value={draft.durationDays}
                            onChange={(e) =>
                              setPlanDrafts((p) => ({
                                ...p,
                                [plan.id]: { ...draft, durationDays: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-[#C4C6CF] px-3 py-2 text-sm tabular-nums"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-semibold text-[#191C1E]">
                          Max Listings
                          <input
                            type="number"
                            min="1"
                            value={draft.maxListings}
                            onChange={(e) =>
                              setPlanDrafts((p) => ({
                                ...p,
                                [plan.id]: { ...draft, maxListings: e.target.value },
                              }))
                            }
                            className="rounded-lg border border-[#C4C6CF] px-3 py-2 text-sm tabular-nums"
                          />
                        </label>
                      </div>

                      <label className="flex items-center gap-2 text-sm font-semibold text-[#191C1E]">
                        <input
                          type="checkbox"
                          checked={draft.isActive}
                          onChange={(e) =>
                            setPlanDrafts((p) => ({
                              ...p,
                              [plan.id]: { ...draft, isActive: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 accent-[#00152F]"
                        />
                        Plan Active
                      </label>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSavePlan(plan.id)}
                        className="mt-auto rounded-lg bg-[#00152F] py-2.5 text-sm font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
                      >
                        {busy ? "Saving..." : "Save Plan Configuration"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
