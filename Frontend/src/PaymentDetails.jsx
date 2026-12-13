import { useState } from "react";
import { Link } from "react-router-dom";
import { MdArrowBack, MdInfo, MdCreditCard, MdCheck, MdCheckCircle } from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { plans } from "./plansData";

/* ------------------------------------------------------------------
   Display-only "Payment Details" page. It makes no server calls and
   does not read or store card numbers. Real card payments must go
   through a payment gateway, not your own form.

   Props
   - planKey: "basic" or "monthly" (the plan chosen on the plans page)
   - onSubmit({ planKey, email, city }): called when the form is
     submitted. Put your existing "pay / activate plan" logic here.
   - plansPath / dashboardPath: where the back link and button go.
------------------------------------------------------------------- */
const payable = [plans.basic, plans.monthly];

const inputCls =
  "w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

export default function PaymentDetails({
  planKey = "basic",
  onSubmit,
  plansPath = "/",
  dashboardPath = "/",
}) {
  const [selected, setSelected] = useState(planKey === "monthly" ? "monthly" : "basic");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [done, setDone] = useState(false);

  const plan = plans[selected];
  const total = `Rs. ${plan.price.toLocaleString()}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit({ planKey: selected, email, city });
    setDone(true);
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
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">Payment Details</h1>
            <p className="text-body-md text-light-on-surface-variant">Complete your billing details to activate your listing plan.</p>
          </div>
          <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEF3C7] text-[#78350F] font-label text-label-md">
            <MdInfo className="text-title-md" aria-hidden="true" />
            <span>Demo Checkout — Not Live</span>
          </span>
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

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Cardholder Name</span>
                <input type="text" autoComplete="off" placeholder="Name on card" className={inputCls} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Card Number</span>
                <input type="text" inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" className={`${inputCls} font-numeric tabular-nums`} />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Expiry Date</span>
                  <input type="text" inputMode="numeric" autoComplete="off" placeholder="MM / YY" className={`${inputCls} font-numeric tabular-nums`} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Security Code (CVV)</span>
                  <input type="password" inputMode="numeric" autoComplete="off" placeholder="123" className={`${inputCls} font-numeric tabular-nums`} />
                </label>
              </div>

              <div className="border-t border-light-outline-variant/40 pt-4 flex flex-col gap-4">
                <h3 className="font-headline text-title-md text-light-on-surface">Billing Contact</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">Receipt Email</span>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-md text-light-on-surface">City / Area</span>
                    <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Nugegoda" className={inputCls} />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full py-3 rounded-[10px] bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg hover:bg-gold-accent transition-colors duration-150"
              >
                Confirm &amp; Pay — {total}
              </button>

              {done && (
                <div className="rounded-[10px] bg-[#DCFCE7] text-[#14532D] px-4 py-3 text-body-sm flex items-start gap-2.5">
                  <MdCheckCircle className="text-title-md shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-label text-label-md">Demo checkout complete</p>
                    <p className="mt-0.5">No payment was processed.</p>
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
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">Owner Plan</span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface-variant">Selected Plan</span>
                <select value={selected} onChange={(e) => { setSelected(e.target.value); setDone(false); }} className={inputCls}>
                  {payable.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name} — {p.priceLabel} / {p.unit}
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