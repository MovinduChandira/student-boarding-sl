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
      <section className="mx-auto min-h-[550px] max-w-[1000px]">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Saved Rooms
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
            My{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              Favourites ({favourites.length})
            </span>
          </h1>
        </div>

        {usingDemoData && (
          <p className="glass-subtle mb-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
            Showing sample listings for frontend testing.
          </p>
        )}

        {loading && (
          <div className="glass-card mb-4 rounded-2xl p-6 text-slate-600">
            Loading favourites...
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
            {error}
          </div>
        )}

        {!loading && !error && favourites.length === 0 && (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 ring-1 ring-blue-200">
              <FiHeart size={32} className="text-blue-600" />
            </div>

            <h2 className="text-2xl font-bold text-slate-900">No favourites yet</h2>

            <p className="mt-2 text-sm text-slate-600">
              Click the heart icon on a boarding to add it to your favourites.
            </p>

            <Link
              to={homePath}
              className="mt-6 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
            >
              Browse Listings
            </Link>
          </div>
        )}

        {/* FAVOURITE LISTINGS */}
        <div className="space-y-5">
          {favourites.map((listing) => (
            <article
              key={listing.id}
              className="glass-card relative flex flex-col gap-6 rounded-2xl p-5 transition hover:border-blue-300 sm:flex-row sm:items-center"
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
                  className="h-44 w-full rounded-xl object-cover transition duration-300 hover:scale-105 sm:w-40"
                />
              </Link>

              <div className="flex-1 pr-10">
                <h2 className="text-xl font-bold text-slate-900 md:text-2xl">
                  {listing.type}
                </h2>

                <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                  <FiMapPin className="shrink-0 text-blue-600" />
                  {listing.place}
                </p>

                <p className="mt-3 text-lg font-extrabold text-blue-600">
                  {listing.price}
                </p>

                <Link
                  to={`${detailsPath}/${encodeURIComponent(listing.id)}`}
                  state={{
                    listing,
                    from: location.pathname,
                  }}
                  className="mt-5 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-7 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
                >
                  View details
                </Link>
              </div>

              <button
                type="button"
                onClick={() => removeFavourite(listing.id)}
                title="Remove from favourites"
                aria-label={`Remove ${listing.title || listing.type} from favourites`}
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500 transition hover:scale-110 hover:bg-rose-100"
              >
                <FiHeart size={20} className="fill-rose-500 text-rose-500" />
              </button>
            </article>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}
