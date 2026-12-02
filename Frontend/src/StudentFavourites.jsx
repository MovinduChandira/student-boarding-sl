import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiHeart, FiMapPin } from "react-icons/fi";

import DashboardLayout from "./DashboardLayout.jsx";
import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";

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

  const homePath = isTesting
    ? "/test-student"
    : "/student-home";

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
      <section className="mx-auto min-h-[500px] max-w-[920px]">
        <h1 className="mb-5 text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          My Favourites ({favourites.length})
        </h1>

        {usingDemoData && (
          <p className="glass-subtle mb-4 inline-block rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#3D608C]">
            Showing sample listings for frontend testing.
          </p>
        )}

        {loading && (
          <div className="glass-card mb-4 rounded-2xl p-5 text-sm text-[#4A6587]">
            Loading favourites...
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        {!loading && !error && favourites.length === 0 && (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F1FD]">
              <FiHeart size={22} className="text-[#5B86C9]" />
            </div>

            <h2 className="text-lg font-bold text-[#1E3A5F]">No favourites yet</h2>

            <p className="mt-1.5 text-xs text-[#4A6587]">
              Click the heart icon on a boarding to add it to your favourites.
            </p>

            <Link
              to={homePath}
              className="mt-5 inline-block rounded-xl bg-[#5B86C9] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
            >
              Browse Listings
            </Link>
          </div>
        )}

        {/* FAVOURITE LISTINGS */}
        <div className="space-y-4">
          {favourites.map((listing) => (
            <article
              key={listing.id}
              className="glass-card relative flex flex-col gap-4 rounded-2xl p-4 transition hover:border-[#93C5FD] sm:flex-row sm:items-center"
            >
              <Link
                to={`${detailsPath}/${encodeURIComponent(listing.id)}`}
                state={{
                  listing,
                  from: location.pathname,
                }}
                className="shrink-0 overflow-hidden rounded-xl"
              >
                <img
                  src={listing.img}
                  alt={listing.title || listing.type}
                  className="h-32 w-full rounded-xl object-cover transition duration-300 hover:scale-105 sm:w-36"
                />
              </Link>

              <div className="flex-1 pr-9">
                <h2 className="text-base font-bold text-[#1E3A5F] md:text-lg">
                  {listing.type}
                </h2>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4A6587]">
                  <FiMapPin className="shrink-0 text-[#5B86C9]" />
                  {listing.place}
                </p>

                <p className="mt-2 text-sm font-extrabold text-[#4B75BA]">
                  {listing.price}
                </p>

                <Link
                  to={`${detailsPath}/${encodeURIComponent(listing.id)}`}
                  state={{
                    listing,
                    from: location.pathname,
                  }}
                  className="mt-3 inline-block rounded-xl bg-[#5B86C9] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
                >
                  View details
                </Link>
              </div>

              <button
                type="button"
                onClick={() => removeFavourite(listing.id)}
                title="Remove from favourites"
                aria-label={`Remove ${listing.title || listing.type} from favourites`}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500 transition hover:scale-110"
              >
                <FiHeart size={15} className="fill-rose-500 text-rose-500" />
              </button>
            </article>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}
