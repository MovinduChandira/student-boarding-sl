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

  const [query, setQuery] = useState("");
  const trimmedQ = query.trim();
  const filtersPath = `${isTesting ? "/test-student-filters" : "/student-filters"}${
    trimmedQ ? `?q=${encodeURIComponent(trimmedQ)}` : ""
  }`;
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
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label className="relative flex flex-1 items-center">
          <FiSearch
            size={16}
            className="pointer-events-none absolute left-3.5 text-[#43474E]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search listings..."
            className="w-full rounded-full border border-[#C4C6CF] bg-white py-2.5 pl-10 pr-4 text-sm text-[#191C1E] outline-none transition placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
          />
        </label>

        <Link
          to={filtersPath}
          className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#00152F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2A4A]"
        >
          <FiSliders size={15} />
          Filters
        </Link>
      </div>

      {/* ALL LISTINGS HEADING + COUNT */}
      <div id="all-listings" className="mb-4 mt-6 flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[#191C1E]">
          All Listings
        </h2>
        {!loading && !error && (
          <span className="text-xs text-[#43474E]">
            <span className="font-semibold tabular-nums text-[#00152F]">
              {results.length}
            </span>{" "}
            boarding places
          </span>
        )}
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

      {/* LISTING CARDS */}
      {results.length === 0 ? (
        !loading &&
        !error && (
          <div className="flex flex-col items-center gap-2 rounded-md border border-[#C4C6CF]/60 bg-white p-8 text-center">
            <FiSearch size={24} className="text-[#74777F]" />
            <p className="text-base font-semibold text-[#191C1E]">
              No listings found
            </p>
            <p className="text-xs text-[#43474E]">
              Try clearing your search.
            </p>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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