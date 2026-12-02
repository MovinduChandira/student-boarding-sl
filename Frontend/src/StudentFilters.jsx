import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import {
  FiSearch,
  FiWifi,
  FiArrowLeft,
  FiHeart,
  FiMapPin,
} from "react-icons/fi";
import SearchFilters from "./SearchFilters.jsx";
import { allListings } from "./listingsData.js";
import { Footer } from "./App.jsx";
import { listingsApi } from "./api.js";

import {
  useFavourites,
  toggleFavourite,
} from "./favouritesStorage.js";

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

  const [filters, setFilters] = useState(initialFilters);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");

  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [usingDemoData, setUsingDemoData] =
    useState(isTesting);

  const favouriteIds = useFavourites();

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

  function isFavourite(listingId) {
    return favouriteIds.some(
      (id) => String(id) === String(listingId)
    );
  }

  function handleFavourite(listingId) {
    if (listingId == null) return;

    toggleFavourite(listingId);
  }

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
      if (sortBy === "low") return getPrice(a) - getPrice(b);
      if (sortBy === "high") return getPrice(b) - getPrice(a);

      if (sortBy === "nearest") {
        const first = getDistance(a);
        const second = getDistance(b);
        if (first === second) return 0;
        return first < second ? -1 : 1;
      }

      return 0;
    });

  return (
    <div className="app-bg min-h-screen text-[#1E3A5F]">
      <div className="mx-auto max-w-6xl px-4 py-5 md:px-6">
        {/* Header */}
        <header className="pastel-blue-surface mb-6 flex flex-wrap items-center gap-4 rounded-2xl px-4 py-2.5 text-white">
          <Link to="/test-student">
            <img
              src="/images/logo.png"
              alt="Boarding.lk"
              className="w-28 object-contain"
            />
          </Link>

          <label className="flex min-w-[180px] flex-1 items-center gap-2.5 rounded-xl bg-white px-3.5 py-2 text-sm text-[#1E3A5F]">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by university or location"
              className="w-full bg-transparent text-[#1E3A5F] outline-none placeholder:text-slate-400"
            />
            <FiSearch className="text-[#5B86C9]" />
          </label>
        </header>

        {/* Title and sorting */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
            Filters
          </h1>

          <label className="flex items-center gap-2.5 text-xs font-bold text-[#2C4A70]">
            <span>Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-[#C7DDFB] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] outline-none focus:ring-2 focus:ring-[#5B86C9]/30"
            >
              <option value="recommended">Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="nearest">Nearest First</option>
            </select>
          </label>
        </div>

        {usingDemoData && (
          <p className="glass-subtle mb-4 inline-block rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#3D608C]">
            Showing sample listings for frontend testing.
          </p>
        )}

        {/* MAIN CONTENT */}
        <div className="grid items-start gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
          <SearchFilters filters={filters} setFilters={setFilters} />

          <section className="min-w-0 space-y-3.5">
            {loading && <p className="text-sm text-[#4A6587]">Loading listings...</p>}

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                {error}
              </div>
            )}

            <p className="text-xs font-bold text-[#4B75BA]">
              {results.length} boarding listings found
            </p>

            {!loading && !error && results.length === 0 && (
              <div className="glass-card rounded-2xl p-6 text-sm text-[#4A6587]">
                No listings match your selected filters. Try clearing some filters.
              </div>
            )}

            {results.map((listing) => {
              const liked = isFavourite(listing.id);
              const facilities = Array.isArray(listing.facilities)
                ? listing.facilities
                : [];

              return (
                <article
                  key={listing.id}
                  className="glass-card relative flex flex-col gap-4 rounded-2xl p-3.5 transition hover:border-[#93C5FD] sm:flex-row"
                >
                  <img
                    src={listing.img}
                    alt={listing.title || listing.type}
                    className="h-36 w-full rounded-xl object-cover sm:h-32 sm:w-36"
                  />

                  <div className="min-w-0 flex-1">
                    <h3 className="pr-9 text-base font-bold text-[#1E3A5F]">
                      {listing.title || listing.type}
                    </h3>

                    <p className="mt-1 text-sm font-extrabold text-[#4B75BA]">
                      {listing.price}
                    </p>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4A6587]">
                      <FiMapPin className="shrink-0 text-[#5B86C9]" />
                      {listing.place}
                    </p>

                    <p className="mt-1 text-[11px] text-[#557094]">
                      {getDistance(listing) !== Infinity
                        ? `${getDistance(listing)} km from university`
                        : "Distance unavailable"}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {facilities.map((facility, index) => (
                        <span
                          key={index}
                          className="glass-subtle flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium text-[#294973]"
                        >
                          {facility === "Wi-Fi" && <FiWifi className="text-[#5B86C9]" />}
                          {facility}
                        </span>
                      ))}
                    </div>

                    <Link
                      to={`${detailsPath}/${encodeURIComponent(listing.id)}`}
                      state={{
                        listing,
                        from: location.pathname,
                      }}
                      className="mt-3 inline-block rounded-xl bg-[#5B86C9] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
                    >
                      View Details
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleFavourite(listing.id)}
                    aria-pressed={liked}
                    aria-label={liked ? "Remove from favourites" : "Add to favourites"}
                    title={liked ? "Remove from favourites" : "Add to favourites"}
                    className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#DCEAFE] bg-[#F1F7FE] transition hover:scale-110"
                  >
                    <FiHeart
                      size={15}
                      className={
                        liked ? "fill-rose-500 text-rose-500" : "text-[#4A6587]"
                      }
                    />
                  </button>
                </article>
              );
            })}
          </section>
        </div>

        <div className="mt-6">
          <Link
            to="/test-student"
            className="glass-card inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-[#3D608C] transition hover:bg-[#EAF3FC]"
          >
            <FiArrowLeft />
            Back to Home
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
}
