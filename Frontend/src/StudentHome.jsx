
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

  const [usingDemoData, setUsingDemoData] =
    useState(isTesting);

  // ====================================
  // GET LISTINGS FROM AMASHA'S BACKEND
  // ====================================

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    // Use sample data only on development test pages.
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
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  // ====================================
  // SEARCH LISTINGS
  // ====================================

  const results = listings.filter((listing) =>
    `${listing.title || ""} ${listing.type || ""} ${listing.place || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <DashboardLayout role="student">

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-wrap gap-3">

        <label className="flex min-w-[200px] flex-1 items-center gap-3 rounded-lg bg-white px-4 py-3 text-black">

          <FiSearch size={22} />

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search listings..."
            className="w-full outline-none"
          />

        </label>

        <Link
          to={filtersPath}
          className="flex items-center gap-2 rounded-lg bg-[#2F7FD0] px-5 py-3 font-semibold text-white hover:bg-[#2569B0]"
        >
          <FiSliders />
          Filters
        </Link>

      </div>

      {/* ALL LISTINGS HEADING */}

      <h2 className="mb-6 mt-8 text-4xl font-bold text-[#E5B95C]">
        All Listings
      </h2>

      {/* TEMPORARY TESTING NOTICE */}

      {usingDemoData && (
        <p className="mb-4 text-sm text-white/80">
          Showing sample listings for frontend testing.
        </p>
      )}

      {/* LOADING MESSAGE */}

      {loading && (
        <p className="mb-4 text-white/80">
          Loading listings...
        </p>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <p className="mb-4 text-white">
          {error}
        </p>
      )}

      {/* LISTING CARDS */}

      {results.length === 0 ? (
        !loading && !error && (
          <p>No listings found.</p>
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
