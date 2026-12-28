import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import PaymentDetails from "./PaymentDetails.jsx";
import { ownerPlanApi } from "./api.js";
import { activatePlan, getPlanState } from "./ownerPlan.js";

export default function OwnerPayment() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const testing = import.meta.env.DEV && pathname.startsWith("/test-");
  const p = (path) => (testing ? "/test-" + path.slice(1) : path);

  const planKey = params.get("plan") === "monthly" ? "monthly" : "basic";
  const listingId = params.get("listing");

  const [planConfigs, setPlanConfigs] = useState(null);
  const [initialBilling, setInitialBilling] = useState(() =>
    testing ? getPlanState().billing : null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (testing) return;
    let mounted = true;
    ownerPlanApi
      .getPlans()
      .then((data) => {
        if (!mounted || !data) return;
        if (data.plans) setPlanConfigs(data.plans);
        if (data.billing) setInitialBilling(data.billing);
      })
      .catch(() => {
        /* fallback to default display values */
      });
    return () => {
      mounted = false;
    };
  }, [testing]);

  async function handleSubmit({
    planKey: chosen,
    email,
    city,
    cardholderName,
    cardBrand,
    cardLast4,
    cardExpiry,
  }) {
    setErrorMessage("");

    if (testing) {
      activatePlan(chosen);
      if (listingId) {
        navigate(p(`/edit-listing/${listingId}`), {
          state: { notice: "Plan activated. Press Save Changes to publish your listing." },
        });
      } else {
        navigate(p("/owner-listing-plans"), {
          state: { notice: `${chosen === "monthly" ? "Monthly Plan" : "Basic Plan"} activated (demo).` },
        });
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await ownerPlanApi.checkout({
        plan: chosen,
        listingId: listingId ? Number(listingId) : null,
        billing: {
          name: cardholderName,
          email,
          city,
          cardBrand,
          cardLast4,
          cardExpiry,
        },
      });

      if (listingId) {
        navigate(p("/my-listings"), {
          state: { notice: res.message || "Payment confirmed and listing sent for admin approval." },
        });
      } else {
        navigate(p("/owner-listing-plans"), {
          state: { notice: res.message || "Monthly Plan activated." },
        });
      }
    } catch (err) {
      setErrorMessage(err.message || "Payment could not be processed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PaymentDetails
      planKey={planKey}
      listingId={listingId}
      planConfigs={planConfigs}
      initialBilling={initialBilling}
      submitting={submitting}
      errorMessage={errorMessage}
      isDemo={testing}
      onSubmit={handleSubmit}
      plansPath={p("/owner-listing-plans")}
      dashboardPath={testing ? "/test-owner" : "/owner-home"}
    />
  );
}
