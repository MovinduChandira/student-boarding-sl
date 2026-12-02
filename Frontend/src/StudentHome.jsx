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
      <div className="flex flex-wrap gap-2.5">
        <label className="glass-panel flex min-w-[200px] flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2 text-[#1E3A5F]">
          <FiSearch size={16} className="shrink-0 text-[#5B86C9]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search listings..."
            className="w-full bg-transparent text-sm text-[#1E3A5F] outline-none placeholder:text-slate-400"
          />
        </label>

        <Link
          to="/student-filters"
          className="flex items-center gap-2 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
        >
          <FiSliders size={14} />
          Filters
        </Link>
      </div>

      {/* ALL LISTINGS HEADING */}
      <h2 className="mb-4 mt-6 text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
        All Listings
      </h2>

      {usingDemoData && (
        <p className="glass-subtle mb-4 inline-block rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#3D608C]">
          Showing sample listings for frontend testing.
        </p>
      )}

      {loading && (
        <div className="glass-card mb-5 rounded-2xl p-5 text-sm text-[#4A6587]">
          Loading listings...
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* LISTING CARDS */}
      {results.length === 0 ? (
        !loading &&
        !error && (
          <div className="glass-card rounded-2xl p-6 text-center text-sm text-[#4A6587]">
            No listings found.
          </div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
