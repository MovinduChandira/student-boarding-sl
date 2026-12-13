import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MdFavoriteBorder } from "react-icons/md";
import { FiHome } from "react-icons/fi";

import DashboardLayout from "./DashboardLayout.jsx";
import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";
import { genderOf, distanceTextOf, priceOf } from "./AllListingsContent.jsx";

import {
  useFavourites,
  toggleFavourite,
} from "./favouritesStorage.js";

export default function StudentFavourites() {
  const favouriteIds = useFavourites();
  const location = useLocation();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [usingDemoData, setUsingDemoData] =
    useState(isTesting);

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
        setError(
          "Unable to load favourites. Please try again later."
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  const favourites = listings.filter((listing) =>
    favouriteIds.some(
      (id) => String(id) === String(listing.id)
    )
  );

  const listingsPath = isTesting
    ? "/test-student-listings"
    : "/student-listings";

  const detailsPath = isTesting
    ? "/test-boarding-details"
    : "/boarding-details";

  function removeFavourite(listingId) {
    const savedId = favouriteIds.find(
      (id) => String(id) === String(listingId)
    );

    if (savedId !== undefined) {
      toggleFavourite(savedId);
    }
  }

  return (
    <DashboardLayout role="student">
      {/* TOP BAR */}
      <div className="-mx-5 -mt-6 mb-6 flex items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-[#191C1E] sm:text-lg">
            Saved Wishlist
          </h1>
          <p className="truncate text-xs text-[#43474E]">
            Compare shortlisted boarding places near USJ
          </p>
        </div>

        <Link
          to={listingsPath}
          className="flex shrink-0 items-center gap-2 rounded bg-[#00152F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A] sm:text-sm"
        >
          <FiHome size={15} />
          All Listings
        </Link>
      </div>

      <section className="max-w-6xl">
        {usingDemoData && (
          <p className="mb-4 inline-block rounded-full bg-[#F2F4F7] px-3.5 py-1.5 text-xs font-semibold text-[#43474E]">
            Showing sample listings for frontend testing.
          </p>
        )}

        {loading && (
          <div className="mb-4 rounded-md border border-[#C4C6CF]/60 bg-white p-5 text-sm text-[#43474E]">
            Loading favourites...
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {!loading && !error && favourites.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-md border border-[#C4C6CF]/60 bg-white p-12 text-center">
            <MdFavoriteBorder className="text-5xl text-[#74777F]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#191C1E]">
              Your wishlist is empty
            </h2>
            <p className="text-sm text-[#43474E]">
              Save boarding places while browsing to compare prices and
              facilities here.
            </p>
            <Link
              to={listingsPath}
              className="mt-2 rounded bg-[#00152F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
            >
              Browse All Listings
            </Link>
          </div>
        )}

        {/* FAVOURITE LISTINGS */}
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
          {favourites.map((listing) => {
            const name = listing.title || listing.type;
            const gender = genderOf(listing);
            const distance = distanceTextOf(listing);
            const to = `${detailsPath}/${encodeURIComponent(listing.id)}`;

            return (
              <article
                key={listing.id}
                className="flex h-full flex-col overflow-hidden rounded-md border border-[#C4C6CF]/60 bg-white shadow-sm"
              >
                <Link
                  to={to}
                  state={{ listing, from: location.pathname }}
                  className="relative block aspect-[4/3] bg-[#ECEEF1]"
                >
                  <img
                    src={listing.img}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                  {gender && (
                    <span className="absolute right-3 top-3 rounded-full bg-[#00152F] px-2.5 py-1 text-xs font-semibold text-white">
                      {gender}
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col gap-2 p-6">
                  <div>
                    <h2 className="text-lg font-semibold text-[#191C1E]">
                      {name}
                    </h2>
                    <p className="text-xs text-[#43474E]">{listing.place}</p>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-lg font-semibold tabular-nums text-[#00152F]">
                      LKR {priceOf(listing).toLocaleString()}/mo
                    </span>
                    {distance && (
                      <span className="text-xs tabular-nums text-[#43474E]">
                        {distance}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center gap-2 border-t border-[#C4C6CF]/40 pt-4">
                    <Link
                      to={to}
                      state={{ listing, from: location.pathname }}
                      className="flex-1 rounded bg-[#00152F] py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFavourite(listing.id)}
                      aria-label={`Remove ${name} from wishlist`}
                      className="rounded border border-[#BA1A1A]/40 px-3 py-2 text-xs font-semibold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </DashboardLayout>
  );
}