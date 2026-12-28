import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MdFavoriteBorder } from "react-icons/md";
import { FiMapPin } from "react-icons/fi";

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
      <h1 className="mb-5 text-xl font-bold text-[#191C1E]">
        Favourites
      </h1>

      <section>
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
          <div className="flex flex-col items-center gap-2 rounded-md border border-[#C4C6CF]/60 bg-white p-10 text-center">
            <MdFavoriteBorder className="text-4xl text-[#74777F]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#191C1E]">
              Your wishlist is empty
            </h2>
            <p className="text-xs text-[#43474E]">
              Save boarding places while browsing to compare prices and
              facilities here.
            </p>
            <Link
              to={listingsPath}
              className="mt-2 rounded bg-[#00152F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
            >
              Browse All Listings
            </Link>
          </div>
        )}

        {/* FAVOURITE LISTINGS */}
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favourites.map((listing) => {
            const name = listing.title || listing.type;
            const gender = genderOf(listing);
            const distance = distanceTextOf(listing);
            const to = `${detailsPath}/${encodeURIComponent(listing.id)}`;

            return (
              <article
                key={listing.id}
                className="group relative flex flex-col overflow-hidden rounded-lg border border-[#C4C6CF]/60 bg-white text-[#191C1E] shadow-sm transition-all duration-300 hover:shadow-md"
              >
                <Link
                  to={to}
                  state={{ listing, from: location.pathname }}
                  className="relative block overflow-hidden bg-[#ECEEF1]"
                >
                  <img
                    src={listing.img}
                    alt={name}
                    className="h-[135px] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {gender && (
                    <span className="absolute left-2.5 top-2.5 z-10 rounded bg-[#00152F] px-2 py-0.5 text-[11px] font-bold text-white">
                      {gender}
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate text-base font-bold text-[#191C1E]">
                      {name}
                    </h2>
                    {distance && (
                      <span className="shrink-0 pt-0.5 font-mono text-[11px] tabular-nums text-[#43474E]">
                        {distance}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 font-mono text-sm font-bold tabular-nums text-[#191C1E]">
                    LKR {priceOf(listing).toLocaleString()}/mo
                  </p>

                  <p className="mb-3 mt-1.5 flex items-start gap-1 text-xs text-[#43474E]">
                    <FiMapPin
                      className="mt-0.5 shrink-0 text-[#00152F]"
                      size={12}
                    />
                    <span className="line-clamp-1">{listing.place}</span>
                  </p>

                  <div className="mt-auto flex items-center gap-2 border-t border-[#C4C6CF]/40 pt-3">
                    <Link
                      to={to}
                      state={{ listing, from: location.pathname }}
                      className="flex-1 rounded-full bg-[#00152F] py-1.5 text-center text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFavourite(listing.id)}
                      aria-label={`Remove ${name} from wishlist`}
                      className="rounded-full border border-[#BA1A1A]/40 px-3 py-1.5 text-xs font-semibold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]"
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