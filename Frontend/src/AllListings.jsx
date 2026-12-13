import { Link } from "react-router-dom";
import PublicLayout from "./PublicLayout";
import { ROUTES } from "./publicRoutes";
import { publicListings } from "./publicSampleData";
import AllListingsContent, { primaryBtn, outlineBtn } from "./AllListingsContent.jsx";

/* Public All Listings (before sign in). The content is shared with the
   student page: see AllListingsContent.jsx. */
export default function AllListings() {
  return (
    <PublicLayout active="all">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AllListingsContent
          listings={publicListings}
          summarySuffix="—no sign-in required to explore."
          renderActions={(item) => (
            <>
              <Link to={ROUTES.details(item.id)} className={primaryBtn}>
                View Details
              </Link>
              <Link to={ROUTES.login} className={outlineBtn}>
                Sign In to Wishlist
              </Link>
            </>
          )}
        />
      </div>
    </PublicLayout>
  );
}