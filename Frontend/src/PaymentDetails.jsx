import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiCreditCard, FiCheck, FiCheckCircle, FiInfo } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { plans as defaultPlans } from "./plansData";

const inputCls =
  "w-full rounded-lg border border-[#C4C6CF] bg-white px-3.5 py-2.5 text-sm text-[#191C1E] outline-none transition-colors focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";

function detectCardBrand(digits) {
  if (digits.startsWith("4")) return "Visa";
  if (digits.startsWith("5") || digits.startsWith("2")) return "Mastercard";
  if (digits.startsWith("3")) return "Amex";
  return "Card";
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value, prevValue = "") {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) {
    if (digits.length === 2 && prevValue.length < value.length && !value.includes("/")) {
      return `${digits}/`;
    }
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
}

function isExpiryValid(expiry) {
  const match = String(expiry || "").trim().match(/^(\d{2})\/(\d{2})$/);
  if (!match) return "Enter expiry as MM/YY.";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "Enter a valid month (01–12).";
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return "Card has expired.";
  }
  return "";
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
}) {
  const [selected, setSelected] = useState(planKey === "monthly" ? "monthly" : "basic");
  const [cardholderName, setCardholderName] = useState(initialBilling?.name || "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState(
    initialBilling?.cardExpiry ? formatExpiry(initialBilling.cardExpiry) : ""
  );
  const [cvv, setCvv] = useState("");
  const [email, setEmail] = useState(initialBilling?.email || "");
  const [city, setCity] = useState(initialBilling?.city || "");
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    setSelected(planKey === "monthly" ? "monthly" : "basic");
  }, [planKey]);

  useEffect(() => {
    if (!initialBilling) return;
    if (initialBilling.name && !cardholderName) setCardholderName(initialBilling.name);
    if (initialBilling.email && !email) setEmail(initialBilling.email);
    if (initialBilling.city && !city) setCity(initialBilling.city);
    if (initialBilling.cardExpiry && !cardExpiry) setCardExpiry(formatExpiry(initialBilling.cardExpiry));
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

  const payable = listingId ? [basicPlan, monthlyPlan] : [monthlyPlan];
  const activeKey = listingId ? selected : "monthly";
  const plan = activeKey === "monthly" ? monthlyPlan : basicPlan;
  const total = `Rs. ${Number(plan.price).toLocaleString()}`;

  function validateForm() {
    const errors = {};
    const trimmedName = cardholderName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      errors.cardholderName = "Enter the cardholder's full name.";
    } else if (!/^[A-Za-z\s.'-]+$/.test(trimmedName)) {
      errors.cardholderName = "Cardholder name can only contain letters and spaces.";
    }

    const cardDigits = cardNumber.replace(/\D/g, "");
    const isAmex = cardDigits.startsWith("34") || cardDigits.startsWith("37");
    const requiredLen = isAmex ? 15 : 16;
    if (!cardDigits) {
      errors.cardNumber = "Enter your card number.";
    } else if (cardDigits.length !== requiredLen) {
      errors.cardNumber = `Card number must be ${requiredLen} digits.`;
    }

    const expErr = isExpiryValid(cardExpiry);
    if (expErr) errors.cardExpiry = expErr;

    const cvvDigits = cvv.replace(/\D/g, "");
    if (!cvvDigits) {
      errors.cvv = "Enter the security code.";
    } else if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      errors.cvv = "CVV must be 3 or 4 digits.";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid receipt email address.";
    }

    const trimmedCity = city.trim();
    if (!trimmedCity || trimmedCity.length < 2) {
      errors.city = "Enter your city or area.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  const clearError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const digits = cardNumber.replace(/\D/g, "");
    const cardLast4 = digits.slice(-4) || initialBilling?.cardLast4 || "";
    const cardBrand = digits ? detectCardBrand(digits) : initialBilling?.cardBrand || "Visa";

    if (onSubmit) {
      await onSubmit({
        planKey: activeKey,
        email: email.trim(),
        city: city.trim(),
        cardholderName: cardholderName.trim(),
        cardBrand,
        cardLast4,
        cardExpiry: cardExpiry.trim(),
      });
    }
    if (isDemo) setDone(true);
  };

  return (
    <DashboardLayout role="owner">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link
              to={plansPath}
              className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#00152F] hover:underline"
            >
              <FiArrowLeft />
              <span>Back to Listing Plans</span>
            </Link>
            <h1 className="text-xl font-semibold text-[#191C1E]">
              Payment Details
            </h1>
          </div>
          {isDemo && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#78350F]">
              <FiInfo />
              <span>Demo Checkout — Not Live</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Form */}
          <section className="flex flex-col gap-6 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm lg:col-span-7 md:p-8">
            <div className="flex items-center justify-between border-b border-[#C4C6CF]/40 pb-4">
              <div className="flex items-center gap-2">
                <FiCreditCard className="text-lg text-[#00152F]" />
                <h2 className="text-lg font-semibold text-[#191C1E]">Card Payment</h2>
              </div>
              <span className="text-xs font-semibold text-[#43474E]">LKR Currency</span>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {errorMessage}
              </p>
            )}

            <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#191C1E]">Cardholder Name</span>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => {
                    setCardholderName(e.target.value);
                    clearError("cardholderName");
                  }}
                  autoComplete="off"
                  placeholder="Name on card"
                  className={`${inputCls} ${fieldErrors.cardholderName ? "border-red-500" : ""}`}
                />
                {fieldErrors.cardholderName && (
                  <span className="text-xs font-semibold text-red-600">{fieldErrors.cardholderName}</span>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#191C1E]">Card Number</span>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => {
                    setCardNumber(formatCardNumber(e.target.value));
                    clearError("cardNumber");
                  }}
                  inputMode="numeric"
                  maxLength={19}
                  autoComplete="off"
                  placeholder="0000 0000 0000 0000"
                  className={`${inputCls} tabular-nums ${fieldErrors.cardNumber ? "border-red-500" : ""}`}
                />
                {fieldErrors.cardNumber && (
                  <span className="text-xs font-semibold text-red-600">{fieldErrors.cardNumber}</span>
                )}
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[#191C1E]">Expiry Date</span>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => {
                      setCardExpiry((prev) => formatExpiry(e.target.value, prev));
                      clearError("cardExpiry");
                    }}
                    inputMode="numeric"
                    maxLength={5}
                    autoComplete="off"
                    placeholder="MM/YY"
                    className={`${inputCls} tabular-nums ${fieldErrors.cardExpiry ? "border-red-500" : ""}`}
                  />
                  {fieldErrors.cardExpiry && (
                    <span className="text-xs font-semibold text-red-600">{fieldErrors.cardExpiry}</span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-[#191C1E]">Security Code (CVV)</span>
                  <input
                    type="password"
                    value={cvv}
                    onChange={(e) => {
                      setCvv(e.target.value.replace(/\D/g, "").slice(0, 4));
                      clearError("cvv");
                    }}
                    inputMode="numeric"
                    maxLength={4}
                    autoComplete="off"
                    placeholder="123"
                    className={`${inputCls} tabular-nums ${fieldErrors.cvv ? "border-red-500" : ""}`}
                  />
                  {fieldErrors.cvv && (
                    <span className="text-xs font-semibold text-red-600">{fieldErrors.cvv}</span>
                  )}
                </label>
              </div>

              <div className="flex flex-col gap-4 border-t border-[#C4C6CF]/40 pt-4">
                <h3 className="text-sm font-semibold text-[#191C1E]">Billing Contact</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#191C1E]">Receipt Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearError("email");
                      }}
                      placeholder="you@example.com"
                      className={`${inputCls} ${fieldErrors.email ? "border-red-500" : ""}`}
                    />
                    {fieldErrors.email && (
                      <span className="text-xs font-semibold text-red-600">{fieldErrors.email}</span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-[#191C1E]">City / Area</span>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        clearError("city");
                      }}
                      placeholder="Nugegoda"
                      className={`${inputCls} ${fieldErrors.city ? "border-red-500" : ""}`}
                    />
                    {fieldErrors.city && (
                      <span className="text-xs font-semibold text-red-600">{fieldErrors.city}</span>
                    )}
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-lg bg-[#FDBF35] py-3 text-sm font-bold text-[#412D00] transition hover:bg-[#F7D878] disabled:opacity-60"
              >
                {submitting ? "Processing Payment..." : `Confirm & Pay — ${total}`}
              </button>

              {done && (
                <div className="flex items-start gap-2.5 rounded-lg bg-[#DCFCE7] px-4 py-3 text-xs text-[#14532D]">
                  <FiCheckCircle className="mt-0.5 shrink-0 text-base" />
                  <div>
                    <p className="font-semibold">Demo checkout complete</p>
                    <p className="mt-0.5">No real payment was processed.</p>
                  </div>
                </div>
              )}
            </form>
          </section>

          {/* Summary (no Owner Plan label) */}
          <aside className="lg:col-span-5">
            <div className="flex flex-col gap-4 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#191C1E]">Order Summary</h2>
              </div>

              {listingId && (
                <p className="text-xs font-semibold text-[#43474E]">
                  Paying to publish listing #{listingId}
                </p>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#43474E]">Selected Plan</span>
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

              <div className="flex items-center justify-between border-y border-[#C4C6CF]/40 py-4 text-sm">
                <span className="text-[#43474E]">{plan.name}</span>
                <span className="font-semibold tabular-nums text-[#191C1E]">{total}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#191C1E]">Total Due</span>
                <span className="text-xl font-bold tabular-nums text-[#00152F]">{total}</span>
              </div>

              <ul className="flex flex-col gap-2 rounded-lg bg-[#F2F4F7] p-4 text-xs text-[#43474E]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <FiCheck className="shrink-0 text-[#15803D]" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
