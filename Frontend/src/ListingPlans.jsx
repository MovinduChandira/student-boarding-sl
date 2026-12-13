import { useState } from "react";
import { MdCheck, MdCardGiftcard } from "react-icons/md";
import PublicLayout from "./PublicLayout";
import FreeListingPopup from "./FreeListingPopup";
import { plans } from "./plansData";

/* ------------------------------------------------------------------
   Display-only "Choose Your Plan" page. It makes no server calls.

   Props
   - freeListingAvailable: true shows the "Free Listing" card (new owners
     who have not used their free listing yet). Decide this from your own
     data, and also enforce it on the server.
   - onSelectPlan(planKey): called with "free", "basic" or "monthly".
     Put your existing select/navigate logic here.
   - dashboardPath: where the "Owner Dashboard" button goes.
------------------------------------------------------------------- */
function PlanCard({ plan, onSelect, highlight, buttonLabel = "Select" }) {
  return (
    <article
      className={`relative bg-light-surface-container-lowest rounded-[16px] border shadow-md p-8 flex flex-col gap-6 ${
        highlight ? "border-light-primary ring-1 ring-light-primary" : "border-light-outline-variant/60"
      }`}
    >
      {highlight && (
        <span className="absolute -top-3 left-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
          <MdCardGiftcard className="text-body-md" aria-hidden="true" />
          New owner offer
        </span>
      )}
      <div className="flex flex-col gap-2 border-b border-light-outline-variant/40 pb-4">
        <h2 className="font-headline text-headline-sm text-light-on-surface">{plan.name}</h2>
        <p className="font-numeric text-headline-lg text-light-primary font-bold tabular-nums">
          {plan.priceLabel}{" "}
          <span className="font-body text-body-md font-normal text-light-on-surface-variant">/ {plan.unit}</span>
        </p>
      </div>
      <ul className="flex flex-col gap-3 text-body-md text-light-on-surface">
        {plan.features.map((f) => (
          <li key={f} className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <MdCheck className="text-label-md" aria-hidden="true" />
            </span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onSelect(plan.key)}
        className="mt-auto w-full py-2.5 rounded-full bg-light-primary text-light-on-primary text-center font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
      >
        {buttonLabel}
      </button>
    </article>
  );
}

export default function ListingPlans({ freeListingAvailable = false, onSelectPlan = () => {}, dashboardPath = "/" }) {
  // New owners see the "first listing is free" popup when the page opens.
  const [popupOpen, setPopupOpen] = useState(freeListingAvailable);

  return (
    <PublicLayout variant="owner" dashboardPath={dashboardPath}>
      <FreeListingPopup
        open={popupOpen && freeListingAvailable}
        onClose={() => setPopupOpen(false)}
        onUseFree={() => {
          setPopupOpen(false);
          onSelectPlan("free");
        }}
      />
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col gap-8">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">Choose Your Plan</h1>
          <p className="text-body-lg text-light-on-surface-variant">Pick the plan that suits how you advertise your boarding.</p>
        </div>

        {freeListingAvailable && (
          <div className="max-w-3xl w-full mx-auto flex items-center gap-3 rounded-[12px] bg-[#DCFCE7] text-[#14532D] px-4 py-3">
            <MdCardGiftcard className="text-title-lg shrink-0" aria-hidden="true" />
            <p className="text-body-md">
              <span className="font-label text-label-lg">Welcome!</span> Your first listing is free. You can still choose a paid plan below at any time.
            </p>
          </div>
        )}

        <section
          className={`grid grid-cols-1 gap-8 w-full mx-auto items-stretch ${
            freeListingAvailable ? "md:grid-cols-3 max-w-5xl" : "md:grid-cols-2 max-w-3xl"
          }`}
        >
          {freeListingAvailable && (
            <PlanCard plan={plans.free} onSelect={onSelectPlan} highlight buttonLabel="Use Free Listing" />
          )}
          <PlanCard plan={plans.basic} onSelect={onSelectPlan} />
          <PlanCard plan={plans.monthly} onSelect={onSelectPlan} />
        </section>
      </div>
    </PublicLayout>
  );
}