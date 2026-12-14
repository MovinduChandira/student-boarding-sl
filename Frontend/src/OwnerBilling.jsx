import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiArrowLeft, FiCreditCard, FiSave, FiCheckCircle } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { ownerPlanApi } from "./api.js";
import { getPlanState, saveDemoBilling } from "./ownerPlan.js";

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

const inputCls =
  "w-full rounded-lg border border-[#C4C6CF] bg-white px-3.5 py-2.5 text-sm text-[#191C1E] outline-none focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

export default function OwnerBilling() {
  const { pathname } = useLocation();
  const isTesting = import.meta.env.DEV && pathname.startsWith("/test-");
  const plansPath = isTesting ? "/test-owner-listing-plans" : "/owner-listing-plans";

  const [loading, setLoading] = useState(!isTesting);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [planLabel, setPlanLabel] = useState("Basic Plan");
  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [activeSub, setActiveSub] = useState(null);
  const [payments, setPayments] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    cardBrand: "Visa",
    cardLast4: "",
    cardExpiry: "",
    autoRenew: false,
  });

  useEffect(() => {
    if (isTesting) {
      const state = getPlanState();
      setPlanLabel(state.plan === "monthly" ? "Monthly Plan" : "Basic Plan");
      setSelectedPlan(state.plan === "monthly" ? "monthly" : "basic");
      setForm({
        name: state.billing?.name || "",
        email: state.billing?.email || "",
        phone: state.billing?.phone || "",
        address: state.billing?.address || "",
        city: state.billing?.city || "",
        cardBrand: state.billing?.cardBrand || "Visa",
        cardLast4: state.billing?.cardLast4 || "",
        cardExpiry: state.billing?.cardExpiry || "",
        autoRenew: Boolean(state.autoRenew),
      });
      return;
    }

    let mounted = true;
    setLoading(true);
    ownerPlanApi
      .getBilling()
      .then((data) => {
        if (!mounted || !data) return;
        setPlanLabel(data.planLabel || "Basic Plan");
        setSelectedPlan(data.selectedPlan || "basic");
        setActiveSub(data.activeSubscription || null);
        setPayments(Array.isArray(data.payments) ? data.payments : []);
        if (data.billing) {
          setForm({
            name: data.billing.name || "",
            email: data.billing.email || "",
            phone: data.billing.phone || "",
            address: data.billing.address || "",
            city: data.billing.city || "",
            cardBrand: data.billing.cardBrand || "Visa",
            cardLast4: data.billing.cardLast4 || "",
            cardExpiry: data.billing.cardExpiry || "",
            autoRenew: Boolean(data.billing.autoRenew),
          });
        }
      })
      .catch((err) => {
        if (mounted) setError(err.message || "Could not load billing details.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isTesting]);

  const updateField = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  async function handleSave(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (isTesting) {
      saveDemoBilling(form);
      setMessage("Billing details updated (demo mode).");
      return;
    }

    setSaving(true);
    try {
      const res = await ownerPlanApi.updateBilling(form);
      if (res.billing) {
        setForm({
          name: res.billing.name || "",
          email: res.billing.email || "",
          phone: res.billing.phone || "",
          address: res.billing.address || "",
          city: res.billing.city || "",
          cardBrand: res.billing.cardBrand || "Visa",
          cardLast4: res.billing.cardLast4 || "",
          cardExpiry: res.billing.cardExpiry || "",
          autoRenew: Boolean(res.billing.autoRenew),
        });
      }
      setActiveSub(res.activeSubscription || null);
      setMessage(res.message || "Billing details saved.");
    } catch (err) {
      setError(err.message || "Failed to save billing details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to={plansPath}
              className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00152F] hover:underline"
            >
              <FiArrowLeft />
              Back to Listing Plans
            </Link>
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Manage Billing Details
            </h1>
            <p className="text-xs text-[#43474E]">
              Update your billing contact, saved payment card summary, and monthly renewal preferences
            </p>
          </div>
          <div className="rounded-lg border border-[#C4C6CF]/60 bg-white px-4 py-2 text-right">
            <p className="text-[11px] font-semibold uppercase text-[#43474E]">
              Current Plan
            </p>
            <p className="text-sm font-bold text-[#00152F]">{planLabel}</p>
          </div>
        </div>

        {message && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-semibold text-[#14532D]"
          >
            <FiCheckCircle />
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

        {loading ? (
          <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
            Loading billing details...
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="flex flex-col gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-2 border-b border-[#C4C6CF]/40 pb-3">
                <FiCreditCard className="text-lg text-[#00152F]" />
                <h2 className="text-lg font-semibold text-[#191C1E]">
                  Billing Contact &amp; Payment Preferences
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                  Billing Name
                  <input
                    required
                    value={form.name}
                    onChange={updateField("name")}
                    placeholder="Full name or business name"
                    className={inputCls}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                  Receipt Email
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={updateField("email")}
                    placeholder="billing@example.com"
                    className={inputCls}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                  Billing Phone
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={updateField("phone")}
                    placeholder="+94 77 123 4567"
                    className={inputCls}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                  City / Area
                  <input
                    required
                    value={form.city}
                    onChange={updateField("city")}
                    placeholder="Nugegoda"
                    className={inputCls}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E] sm:col-span-2">
                  Billing Address
                  <input
                    value={form.address}
                    onChange={updateField("address")}
                    placeholder="Street address"
                    className={inputCls}
                  />
                </label>
              </div>

              <div className="border-t border-[#C4C6CF]/40 pt-4">
                <h3 className="mb-3 text-sm font-semibold text-[#191C1E]">
                  Saved Card Reference (masked only — no full card numbers stored)
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                    Card Brand
                    <select
                      value={form.cardBrand}
                      onChange={updateField("cardBrand")}
                      className={inputCls}
                    >
                      <option value="Visa">Visa</option>
                      <option value="Mastercard">Mastercard</option>
                      <option value="Amex">American Express</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                    Last 4 Digits
                    <input
                      maxLength={4}
                      inputMode="numeric"
                      value={form.cardLast4}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          cardLast4: e.target.value.replace(/\D/g, "").slice(0, 4),
                        }))
                      }
                      placeholder="4242"
                      className={`${inputCls} tabular-nums`}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#191C1E]">
                    Expiry (MM/YY)
                    <input
                      maxLength={7}
                      value={form.cardExpiry}
                      onChange={updateField("cardExpiry")}
                      placeholder="12/28"
                      className={`${inputCls} tabular-nums`}
                    />
                  </label>
                </div>
              </div>

              {selectedPlan === "monthly" && (
                <label className="flex items-center gap-3 rounded-lg border border-[#C4C6CF]/60 bg-[#F2F4F7] p-4 text-sm font-semibold text-[#191C1E]">
                  <input
                    type="checkbox"
                    checked={form.autoRenew}
                    onChange={updateField("autoRenew")}
                    className="h-4 w-4 accent-[#00152F]"
                  />
                  <span>
                    Auto-renew Monthly Plan automatically every month
                    {activeSub?.endDate ? ` (next renewal: ${formatDate(activeSub.endDate)})` : ""}
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-3">
                <Link
                  to={plansPath}
                  className="rounded-lg border border-[#C4C6CF] px-5 py-2.5 text-sm font-semibold text-[#191C1E] hover:bg-[#F2F4F7]"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00152F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2A4A] disabled:opacity-60"
                >
                  <FiSave />
                  {saving ? "Saving..." : "Save Billing Details"}
                </button>
              </div>
            </form>

            {/* Payment & Invoice History */}
            <section className="overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm">
              <div className="border-b border-[#C4C6CF]/40 p-6">
                <h2 className="text-lg font-semibold text-[#191C1E]">
                  Payment &amp; Invoice History
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7] text-xs font-semibold text-[#43474E]">
                      <th className="px-4 py-3">Invoice / Ref</th>
                      <th className="px-4 py-3">Plan / Listing</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C4C6CF]/40 text-sm">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-[#43474E]">
                          No payments recorded yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="px-4 py-3.5 font-semibold text-[#191C1E]">
                            <div>{pay.invoiceNo || pay.txnRef || `#PAY-${pay.id}`}</div>
                            {pay.txnRef && (
                              <div className="text-xs font-normal text-[#43474E]">
                                {pay.txnRef}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-[#43474E]">
                            <div>{pay.planName || "Listing Plan"}</div>
                            {pay.listingTitle && (
                              <div className="text-xs text-[#43474E]">
                                Listing: {pay.listingTitle}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-semibold tabular-nums text-[#00152F]">
                            {pay.currency || "LKR"} {Number(pay.amount).toLocaleString()}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                pay.status === "successful"
                                  ? "bg-[#DCFCE7] text-[#14532D]"
                                  : pay.status === "refunded"
                                  ? "bg-[#E0F2FE] text-[#0369A1]"
                                  : "bg-[#FEF3C7] text-[#78350F]"
                              }`}
                            >
                              {pay.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs tabular-nums text-[#43474E]">
                            {formatDate(pay.confirmedAt || pay.initiatedAt)}
                          </td>
                        </tr>
                      ))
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
