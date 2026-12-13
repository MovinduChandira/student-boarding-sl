import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import PaymentDetails from "./PaymentDetails.jsx";
import { activatePlan } from "./ownerPlan.js";

// Route this page as /owner-payment (guarded) and /test-owner-payment (unguarded).
// Query: ?plan=basic|monthly&listing=<id of the draft to publish afterwards>
// DEMO: no money moves here. Replace activatePlan with a real gateway callback later.
export default function OwnerPayment() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const testing = pathname.startsWith("/test-");
  const p = (path) => (testing ? "/test-" + path.slice(1) : path);

  const planKey = params.get("plan") === "monthly" ? "monthly" : "basic";
  const listingId = params.get("listing");

  function handleSubmit({ planKey: chosen }) {
    activatePlan(chosen);
    if (listingId) {
      navigate(p(`/edit-listing/${listingId}`), {
        state: { notice: "Plan activated. Press Save Changes to publish your listing." },
      });
    } else {
      navigate(p("/my-listings"));
    }
  }

  return (
    <PaymentDetails
      planKey={planKey}
      onSubmit={handleSubmit}
      plansPath={p("/owner-listing-plans")}
      // The owner home test route is /test-owner (not /test-owner-home)
      dashboardPath={testing ? "/test-owner" : "/owner-home"}
    />
  );
}