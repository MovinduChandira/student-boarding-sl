import { useEffect, useState } from "react";
import { FiSearch, FiSliders } from "react-icons/fi";
import { Link, useLocation } from "react-router-dom";

import DashboardLayout from "./DashboardLayout.jsx";
import ListingCard from "./ListingCard.jsx";

import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";

export default function StudentHome() {
  const location = useLocation();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const filtersPath = isTesting
    ? "/test-student-filters"
    : "/student-filters";

  const [query, setQuery] = useState("");
  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [usingDemoData, setUsingDemoData] = useState(isTesting);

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
          "Unable to load listings. Please try again later."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  const results = listings.filter((listing) =>
    `${listing.title || ""} ${listing.type || ""} ${listing.place || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <DashboardLayout role="student">
      {/* SEARCH AND FILTERS */}
      <div className="flex flex-wrap gap-3">
        <label className="glass-panel flex min-w-[200px] flex-1 items-center gap-3 rounded-2xl px-4 py-3 text-slate-900">
          <FiSearch size={20} className="shrink-0 text-blue-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search listings..."
            className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>

        <Link
          to="/student-filters"
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3 font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
        >
          <FiSliders />
          Filters
        </Link>
      </div>

      {/* ALL LISTINGS HEADING */}
      <div className="mb-6 mt-9">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Verified Accommodations
        </p>
        <h2 className="mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
          All{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Listings
          </span>
        </h2>
      </div>

      {usingDemoData && (
        <p className="glass-subtle mb-5 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
          Showing sample listings for frontend testing.
        </p>
      )}

      {loading && (
        <div className="glass-card mb-6 rounded-2xl p-6 text-slate-600">
          Loading listings...
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* LISTING CARDS */}
      {results.length === 0 ? (
        !loading &&
        !error && (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-600">
            No listings found.
          </div>
        )
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((listing) => (
            <ListingCard
              key={listing.id}
              item={listing}
              role="student"
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
