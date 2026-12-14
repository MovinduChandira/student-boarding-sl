import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MdArrowBack, MdInfo, MdCreditCard, MdCheck, MdCheckCircle } from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { plans as defaultPlans } from "./plansData";

const inputCls =
  "w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

function detectCardBrand(digits) {
  if (digits.startsWith("4")) return "Visa";
  if (digits.startsWith("5") || digits.startsWith("2")) return "Mastercard";
  if (digits.startsWith("3")) return "Amex";
  return "Card";
}

export default function PaymentDetails({
  planKey = "basic",
  listingId = null,
  planConfigs = null,
  initialBilling = null,
  submitting = false,
  errorMessage = "",
  isDemo = false,
  onSubmit,
  plansPath = "/owner-listing-plans",
  dashboardPath = "/owner-home",
}) {
  const [selected, setSelected] = useState(planKey === "monthly" ? "monthly" : "basic");
  const [cardholderName, setCardholderName] = useState(initialBilling?.name || "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState(initialBilling?.cardExpiry || "");
  const [email, setEmail] = useState(initialBilling?.email || "");
  const [city, setCity] = useState(initialBilling?.city || "");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setSelected(planKey === "monthly" ? "monthly" : "basic");
  }, [planKey]);

  useEffect(() => {
    if (!initialBilling) return;
    if (initialBilling.name && !cardholderName) setCardholderName(initialBilling.name);
    if (initialBilling.email && !email) setEmail(initialBilling.email);
    if (initialBilling.city && !city) setCity(initialBilling.city);
    if (initialBilling.cardExpiry && !cardExpiry) setCardExpiry(initialBilling.cardExpiry);
  }, [initialBilling]); // eslint-disable-line react-hooks/exhaustive-deps

  const basicPlan = planConfigs?.basic
    ? {
        key: "basic",
        name: planConfigs.basic.name || "Basic Plan",
        price: Number(planConfigs.basic.price || 1500),
        unit: planConfigs.basic.unit || "Ad",
        features: planConfigs.basic.features || defaultPlans.basic.features,
      }
    : {
        key: "basic",
        name: "Basic Plan",
        price: defaultPlans.basic.price,
        unit: defaultPlans.basic.unit,
        features: defaultPlans.basic.features,
      };

  const monthlyPlan = planConfigs?.monthly
    ? {
        key: "monthly",
        name: planConfigs.monthly.name || "Monthly Plan",
        price: Number(planConfigs.monthly.price || 5000),
        unit: planConfigs.monthly.unit || "month",
        features: planConfigs.monthly.features || defaultPlans.monthly.features,
      }
    : {
        key: "monthly",
        name: "Monthly Plan",
        price: defaultPlans.monthly.price,
        unit: defaultPlans.monthly.unit,
        features: defaultPlans.monthly.features,
      };

  // Without a listingId, checkout is for upgrading to Monthly Plan.
  // With a listingId, owners can pay per listing (Basic) or upgrade to Monthly.
  const payable = listingId ? [basicPlan, monthlyPlan] : [monthlyPlan];
  const activeKey = listingId ? selected : "monthly";
  const plan = activeKey === "monthly" ? monthlyPlan : basicPlan;
  const total = `Rs. ${Number(plan.price).toLocaleString()}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, "");
    const cardLast4 = digits.slice(-4) || initialBilling?.cardLast4 || "";
    const cardBrand = digits ? detectCardBrand(digits) : (initialBilling?.cardBrand || "Visa");

    if (onSubmit) {
      await onSubmit({
        planKey: activeKey,
        email,
        city,
        cardholderName,
        cardBrand,
        cardLast4,
        cardExpiry,
      });
    }
    if (isDemo) setDone(true);
  };

  return (
    <PublicLayout variant="owner" dashboardPath={dashboardPath}>
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link to={plansPath} className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline w-fit">
              <MdArrowBack className="text-title-md" aria-hidden="true" />
              <span>Back to Listing Plans</span>
            </Link>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Payment Details
            </h1>
            <p className="text-body-md text-light-on-surface-variant">
              {activeKey === "monthly"
                ? "Activate your Monthly Plan subscription (renews automatically every month)."
                : "Complete per-listing payment to submit your listing to Admin for approval."}
            </p>
          </div>
          {isDemo && (
            <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEF3C7] text-[#78350F] font-label text-label-md">
              <MdInfo className="text-title-md" aria-hidden="true" />
              <span>Demo Checkout — Not Live</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <section className="lg:col-span-7 bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 shadow-sm p-8 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-light-outline-variant/40 pb-4">
              <div className="flex items-center gap-2">
                <MdCreditCard className="text-title-lg text-light-primary" aria-hidden="true" />
                <h2 className="font-headline text-headline-sm text-light-on-surface">Card Payment</h2>
              </div>
              <span className="font-numeric text-body-sm text-light-on-surface-variant">LKR Currency</span>
            </div>

            {errorMessage && (
              <p role="alert" className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-3 text-body-sm text-red-700 font-semibold">
                {errorMessage}
              </p>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Cardholder Name</span>
                <input
                  type="text"
                  required
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  autoComplete="off"
                  placeholder="Name on card"
                  className={inputCls}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Card Number</span>
                <input
                  type="text"
                  required={!initialBilling?.cardLast4}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={
                    initialBilling?.cardLast4
                      ? `•••• •••• •••• ${initialBilling.cardLast4}`
                      : "0000 0000 0000 0000"
                  }
                  className={`${inputCls} font-numeric tabular-nums`}
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Expiry Date</span>
                  <input
                    type="text"
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="MM / YY"
                    className={`${inputCls} font-numeric tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Security Code (CVV)</span>
                  <input
                    type="password"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123"
                    className={`${inputCls} font-numeric tabular-nums`}
                  />
                </label>
              </div>

              <div className="border-t border-light-outline-variant/40 pt-4 flex flex-col gap-4">
                <h3 className="font-headline text-title-md text-light-on-surface">Billing Contact</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">Receipt Email</span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={inputCls}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">City / Area</span>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Nugegoda"
                      className={inputCls}
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full py-3 rounded-[10px] bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg hover:bg-gold-accent transition-colors duration-150 disabled:opacity-60"
              >
                {submitting ? "Processing Payment..." : `Confirm & Pay — ${total}`}
              </button>

              {done && (
                <div className="rounded-[10px] bg-[#DCFCE7] text-[#14532D] px-4 py-3 text-body-sm flex items-start gap-2.5">
                  <MdCheckCircle className="text-title-md shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-label text-label-md">Demo checkout complete</p>
                    <p className="mt-0.5">No real payment was processed.</p>
                  </div>
                </div>
              )}
            </form>
          </section>

          {/* Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 shadow-sm p-8 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface">Order Summary</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                  Owner Plan
                </span>
              </div>

              {listingId && (
                <p className="text-body-sm text-light-on-surface-variant">
                  Paying to publish listing #{listingId}
                </p>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface-variant">Selected Plan</span>
                <select
                  value={activeKey}
                  disabled={!listingId}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setDone(false);
                  }}
                  className={inputCls}
                >
                  {payable.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name} — Rs. {Number(p.price).toLocaleString()} / {p.unit}
                    </option>
                  ))}
                </select>
              </label>

              <div className="border-y border-light-outline-variant/40 py-4 flex items-center justify-between text-body-md">
                <span className="text-light-on-surface-variant">{plan.name}</span>
                <span className="font-numeric text-light-on-surface tabular-nums">{total}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-headline text-title-lg text-light-on-surface">Total Due</span>
                <span className="font-numeric text-headline-md text-light-primary font-bold tabular-nums">{total}</span>
              </div>

              <ul className="bg-light-surface-container-low rounded-[10px] p-4 flex flex-col gap-2 text-body-sm text-light-on-surface-variant">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <MdCheck className="text-success text-title-md" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
