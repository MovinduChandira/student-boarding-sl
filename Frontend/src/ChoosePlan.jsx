import { useLocation, useNavigate } from "react-router-dom";
import { FiCheck } from "react-icons/fi";
import PublicLayout from "./PublicLayout.jsx";

// Plans are defined here so this page needs no other file.
const plans = [
  { id: "basic", name: "Basic Plan", price: 1000, unit: "Ad", features: ["7 days", "Featured Listing"] },
  { id: "monthly", name: "Monthly Plan", price: 5000, unit: "month", features: ["Up to 10 listings", "Featured Listing", "Priority Support"] },
];

// Choose Your Plan - new navy/gold design inside the common owner layout.
// Only styling changed: plans still come from plans.js and "Select" still
// navigates to the payment page with { planId, listingId }.
export default function ChoosePlan() {
  const navigate = useNavigate();
  const location = useLocation();
  const testing = location.pathname.startsWith("/test-");
  const listingId = location.state?.listingId;

  function select(plan) {
    navigate((testing ? "/test-owner-payment" : "/owner-payment") + `?plan=${plan.id}`, {
      state: { planId: plan.id, planKey: plan.id, listingId },
    });
  }

  return (
    <PublicLayout minimal action={{ label: "Owner Dashboard", to: testing ? "/test-owner" : "/owner-home" }}>
      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-16">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#00152F] md:text-4xl">Choose Your Plan</h1>
          <p className="mt-2 text-base text-[#43474E]">
            Pick the plan that suits how you advertise your boarding.
          </p>
        </div>

        <section className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-2">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className="flex flex-col gap-6 rounded-lg border border-[#C4C6CF]/60 bg-white p-8 shadow-md"
            >
              <div className="border-b border-[#C4C6CF]/40 pb-4">
                <h2 className="text-xl font-semibold text-[#191C1E]">{plan.name}</h2>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[#00152F]">
                  Rs. {plan.price.toLocaleString()}{" "}
                  <span className="text-base font-normal text-[#43474E]">/ {plan.unit}</span>
                </p>
              </div>
              <ul className="flex flex-col gap-3 text-[#191C1E]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7D878] text-[#00152F]">
                      <FiCheck size={12} />
                    </span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => select(plan)}
                className="mt-auto w-full rounded-full bg-[#00152F] py-2.5 font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
              >
                Select
              </button>
            </article>
          ))}
        </section>
      </div>
    </PublicLayout>
  );
}