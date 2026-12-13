import { useEffect, useState } from "react";
import { FiHeart, FiSliders } from "react-icons/fi";
import { MdFavorite, MdFavoriteBorder } from "react-icons/md";
import { Link, useLocation } from "react-router-dom";

import DashboardLayout from "./DashboardLayout.jsx";
import AllListingsContent, {
  primaryBtn,
  outlineBtn,
  priceOf,
} from "./AllListingsContent.jsx";

import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";
import { useFavourites, toggleFavourite } from "./favouritesStorage.js";

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

/* Student All Listings (after sign in). Same content as the public page
   (AllListingsContent.jsx); only the frame and the card buttons differ. */
export default function StudentAllListings() {
  const location = useLocation();
  const user = getUser();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const filtersPath = isTesting ? "/test-student-filters" : "/student-filters";
  const inboxPath = isTesting ? "/test-inbox" : "/inbox";
  const wishlistPath = isTesting ? "/test-favourites" : "/favourites";
  const detailsPath = (id) =>
    isTesting ? `/test-boarding-details/${id}` : `/boarding-details/${id}`;

  // Test mode uses the same sample listings as Home and Wishlist, so hearts match.
  const [listings, setListings] = useState(isTesting ? allListings : []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [usingDemoData, setUsingDemoData] = useState(isTesting);
  const favouriteIds = useFavourites();

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    if (isTesting) {
      setListings(allListings);
      setUsingDemoData(true);
      setLoading(false);
      return;
    }

    setListings([]);
    setUsingDemoData(false);

    listingsApi
      .getAll()
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          throw new Error("Unexpected listing data.");
        }
        setListings(data);
      })
      .catch(() => {
        if (!active) return;
        setListings([]);
        setError("Unable to load listings. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  const isSaved = (id) =>
    favouriteIds.some((x) => String(x) === String(id));

  function toggleWishlist(id) {
    const savedId = favouriteIds.find((x) => String(x) === String(id));
    toggleFavourite(savedId !== undefined ? savedId : id);
  }

  return (
    <DashboardLayout role="student">
      {/* TOP BAR */}
      <div className="-mx-5 -mt-6 mb-6 flex items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="min-w-0">
          <p className="text-base font-bold text-[#191C1E] sm:text-lg">
            All Boarding Listings
          </p>
          {user?.university && (
            <p className="truncate text-xs text-[#43474E]">
              {user.university} Directory
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to={filtersPath}
            className="hidden items-center gap-2 rounded border border-[#C4C6CF] px-3.5 py-2 text-xs font-semibold text-[#00152F] transition hover:bg-[#F2F4F7] sm:flex"
          >
            <FiSliders size={15} />
            Advanced Filters
          </Link>
          <Link
            to={wishlistPath}
            className="flex items-center gap-2 rounded bg-[#00152F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
          >
            <FiHeart size={15} className="text-[#F7D878]" />
            Saved Wishlist
          </Link>
        </div>
      </div>

      {usingDemoData && (
        <p className="mb-4 inline-block rounded-full bg-[#F2F4F7] px-3.5 py-1.5 text-xs font-semibold text-[#43474E]">
          Showing sample listings for frontend testing.
        </p>
      )}

      {loading && (
        <div className="mb-5 rounded-md border border-[#C4C6CF]/60 bg-white p-5 text-sm text-[#43474E]">
          Loading listings...
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <AllListingsContent
        listings={listings}
        loading={loading}
        error={error}
        formatPrice={(item) => `LKR ${priceOf(item).toLocaleString()}/mo`}
        renderOverlay={(item) => (
          <button
            type="button"
            onClick={() => toggleWishlist(item.id)}
            aria-pressed={isSaved(item.id)}
            aria-label={
              isSaved(item.id)
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-light-surface-container-lowest/95 shadow-sm transition-transform hover:scale-105"
          >
            {isSaved(item.id) ? (
              <MdFavorite className="text-title-md text-light-error" aria-hidden="true" />
            ) : (
              <MdFavoriteBorder className="text-title-md text-light-on-surface-variant" aria-hidden="true" />
            )}
          </button>
        )}
        renderActions={(item) => (
          <>
            <Link to={detailsPath(item.id)} className={primaryBtn}>
              View Details
            </Link>
            <Link to={inboxPath} className={outlineBtn}>
              Message Owner
            </Link>
          </>
        )}
      />
    </DashboardLayout>
  );
}