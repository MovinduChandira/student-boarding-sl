import { useEffect, useState } from "react";
import { FiBell, FiHome, FiSearch, FiSliders } from "react-icons/fi";
import { Link, useLocation } from "react-router-dom";

import DashboardLayout from "./DashboardLayout.jsx";
import ListingCard from "./ListingCard.jsx";

import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

export default function StudentHome() {
  const location = useLocation();
  const user = getUser();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const filtersPath = isTesting
    ? "/test-student-filters"
    : "/student-filters";

  const listingsPagePath = isTesting
    ? "/test-student-listings"
    : "/student-listings";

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
      {/* TOP BAR (title, bell, All Listings) */}
      <div className="-mx-5 -mt-6 mb-6 flex items-center justify-between gap-3 border-b border-[#C4C6CF]/60 bg-white px-5 py-3 md:-mx-8 md:px-8">
        <div className="min-w-0">
          <h1 className="text-base font-bold text-[#191C1E] sm:text-lg">
            Student Dashboard
          </h1>
          {user?.university && (
            <p className="truncate text-xs text-[#43474E]">
              {user.university}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#C4C6CF] text-[#191C1E] transition hover:bg-[#F2F4F7]"
          >
            <FiBell size={18} />
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#F7D878]" />
          </button>

          <Link
            to={listingsPagePath}
            className="flex items-center gap-2 rounded bg-[#00152F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2A4A] sm:px-4 sm:text-sm"
          >
            <FiHome size={15} />
            All Listings
          </Link>
        </div>
      </div>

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
          to="/student-filters"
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