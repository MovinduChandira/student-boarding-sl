
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  FiSearch,
  FiWifi,
  FiArrowLeft,
  FiHeart,
} from "react-icons/fi";

import SearchFilters from "./SearchFilters.jsx";
import { allListings } from "./listingsData.js";
import { Footer } from "./App.jsx";
import { listingsApi } from "./api.js";

import {
  useFavourites,
  toggleFavourite,
} from "./favouritesStorage.js";

// ====================================
// INITIAL FILTERS
// ====================================

const initialFilters = {
  distance: 10,
  roomTypes: [],
  genders: [],
  maxRent: 20000,
  facilities: [],
};

export default function StudentFilters() {
  const location = useLocation();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const homePath = isTesting
    ? "/test-student"
    : "/student-home";

  const detailsPath = isTesting
    ? "/test-boarding-details"
    : "/boarding-details";

  const [filters, setFilters] =
    useState(initialFilters);

  const [query, setQuery] = useState("");

  const [sortBy, setSortBy] =
    useState("recommended");

  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [usingDemoData, setUsingDemoData] =
    useState(isTesting);

  const favouriteIds = useFavourites();

  // ====================================
  // GET LISTINGS FROM AMASHA'S BACKEND
  // ====================================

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
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  // ====================================
  // PRICE AND DISTANCE HELPERS
  // ====================================

  function getPrice(listing) {
    if (typeof listing.price === "number") {
      return Number.isFinite(listing.price)
        ? listing.price
        : Infinity;
    }

    const value = String(listing.price ?? "")
      .replace(/,/g, "")
      .match(/\d+(?:\.\d+)?/);

    return value ? Number(value[0]) : Infinity;
  }

  function getDistance(listing) {
    if (
      listing.distanceKm == null ||
      listing.distanceKm === ""
    ) {
      return Infinity;
    }

    const distance = Number(listing.distanceKm);

    return Number.isFinite(distance)
      ? distance
      : Infinity;
  }

  // ====================================
  // FAVOURITES FUNCTIONALITY
  // ====================================

  function isFavourite(listingId) {
    return favouriteIds.some(
      (id) => String(id) === String(listingId)
    );
  }

  function handleFavourite(listingId) {
    if (listingId == null) return;

    toggleFavourite(listingId);
  }

  // ====================================
  // FILTER AND SORT LISTINGS
  // ====================================

  const results = listings
    .filter((listing) => {

      const matchesSearch =
        `${listing.title || ""} ${listing.type || ""} ${listing.place || ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());

      const matchesRoom =
        filters.roomTypes.length === 0 ||
        filters.roomTypes.includes(listing.type);

      const matchesRent =
        getPrice(listing) <= filters.maxRent;

      const distance = getDistance(listing);

      const matchesDistance =
        distance === Infinity
          ? filters.distance === initialFilters.distance
          : distance <= filters.distance;

      const matchesGender =
        filters.genders.length === 0 ||
        (
          Array.isArray(listing.genders) &&
          filters.genders.some((gender) =>
            listing.genders.includes(gender)
          )
        );

      const matchesFacilities =
        filters.facilities.length === 0 ||
        (
          Array.isArray(listing.facilities) &&
          filters.facilities.every((facility) =>
            listing.facilities.includes(facility)
          )
        );

      return (
        matchesSearch &&
        matchesRoom &&
        matchesRent &&
        matchesDistance &&
        matchesGender &&
        matchesFacilities
      );
    })
    .sort((a, b) => {

      if (sortBy === "low") {
        return getPrice(a) - getPrice(b);
      }

      if (sortBy === "high") {
        return getPrice(b) - getPrice(a);
      }

      if (sortBy === "nearest") {
        const first = getDistance(a);
        const second = getDistance(b);

        if (first === second) return 0;
        return first < second ? -1 : 1;
      }

      return 0;
    });

  return (
    <div className="min-h-screen bg-linear-to-b from-[#0A4682] to-[#1B73C4] font-['Albert_Sans',sans-serif] text-white">

      <div className="mx-auto max-w-7xl px-5 py-6 md:px-8">

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center gap-5 rounded-full border border-white/40 bg-[#104D87] px-5 py-3">

          <Link to={homePath}>

            <img
              src="/images/logo.png"
              alt="Boarding.lk"
              className="w-36 object-contain"
            />

          </Link>

          <label className="flex min-w-[200px] flex-1 items-center gap-3 rounded-full bg-white px-4 py-2 text-gray-800">

            <input
              value={query}
              onChange={(e) =>
                setQuery(e.target.value)
              }
              placeholder="Search by university or location"
              className="w-full outline-none"
            />

            <FiSearch />

          </label>

        </header>

        {/* TITLE AND SORTING */}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <h1 className="text-3xl font-bold text-[#E5B95C]">
            Filters
          </h1>

          <label className="flex items-center gap-3">

            <span>Sort by</span>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value)
              }
              className="rounded bg-white px-4 py-2 text-gray-800"
            >

              <option value="recommended">
                Recommended
              </option>

              <option value="low">
                Price: Low to High
              </option>

              <option value="high">
                Price: High to Low
              </option>

              <option value="nearest">
                Nearest First
              </option>

            </select>

          </label>

        </div>

        {/* TEMPORARY TESTING NOTICE */}

        {usingDemoData && (
          <p className="mb-4 text-sm text-white/80">
            Showing sample listings for frontend testing.
          </p>
        )}

        {/* MAIN CONTENT */}

        <div className="grid items-start gap-6 md:grid-cols-[260px_minmax(0,1fr)]">

          {/* EXISTING FILTER OPTIONS */}

          <SearchFilters
            filters={filters}
            setFilters={setFilters}
          />

          {/* FILTER RESULTS */}

          <section className="min-w-0 space-y-4">

            {loading && (
              <p>Loading listings...</p>
            )}

            {error && (
              <div className="rounded-lg bg-[#3886C8] p-6">
                {error}
              </div>
            )}

            <p className="text-sm text-white/80">
              {results.length} boarding listings found
            </p>

            {!loading &&
              !error &&
              results.length === 0 && (

              <div className="rounded-lg bg-[#3886C8] p-6">

                No listings match your selected filters.
                Try clearing some filters.

              </div>

            )}

            {results.map((listing) => {

              const liked = isFavourite(listing.id);

              const facilities =
                Array.isArray(listing.facilities)
                  ? listing.facilities
                  : [];

              return (

                <article
                  key={listing.id}
                  className="relative flex flex-col gap-4 rounded-md bg-[#3886C8] p-4 sm:flex-row"
                >

                  {/* BOARDING IMAGE */}

                  <img
                    src={listing.img}
                    alt={listing.title || listing.type}
                    className="h-40 w-full rounded object-cover sm:h-36 sm:w-40"
                  />

                  {/* BOARDING INFORMATION */}

                  <div className="min-w-0 flex-1">

                    <h3 className="pr-10 text-xl font-bold">
                      {listing.title || listing.type}
                    </h3>

                    <p className="mt-2 font-semibold text-[#F5C400]">
                      {listing.price}
                    </p>

                    <p className="mt-1 text-sm">
                      {listing.place}
                    </p>

                    <p className="mt-1 text-sm">

                      {getDistance(listing) !== Infinity
                        ? `${getDistance(listing)} km from university`
                        : "Distance unavailable"}

                    </p>

                    {/* FACILITIES */}

                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">

                      {facilities.map((facility, index) => (

                        <span
                          key={index}
                          className="flex items-center gap-1"
                        >

                          {facility === "Wi-Fi" && (
                            <FiWifi />
                          )}

                          {facility}

                        </span>

                      ))}

                    </div>

                    {/* VIEW DETAILS BUTTON */}

                    <Link
                      to={`${detailsPath}/${encodeURIComponent(listing.id)}`}
                      state={{
                        listing,
                        from: location.pathname,
                      }}
                      className="mt-4 inline-block rounded-full bg-[#8CBBEB] px-7 py-2 font-semibold text-[#0A4682] hover:bg-[#B5D8F5]"
                    >

                      View Details

                    </Link>

                  </div>

                  {/* FAVOURITES HEART BUTTON */}

                  <button
                    type="button"
                    onClick={() =>
                      handleFavourite(listing.id)
                    }
                    aria-pressed={liked}
                    aria-label={
                      liked
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    title={
                      liked
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    className="absolute right-4 top-4 hover:scale-110"
                  >

                    <FiHeart
                      size={27}
                      className={
                        liked
                          ? "fill-red-500 text-red-500"
                          : "text-white"
                      }
                    />

                  </button>

                </article>

              );
            })}

          </section>

        </div>

        {/* BACK TO HOME BUTTON */}

        <div className="mt-8">

          <Link
            to={homePath}
            className="inline-flex items-center gap-2 rounded bg-[#64A8E1] px-6 py-3 font-semibold text-white hover:bg-[#3886C8]"
          >

            <FiArrowLeft />

            Back to Home

          </Link>

        </div>

      </div>

      {/* EXISTING FOOTER */}

      <Footer />

    </div>
  );
}
