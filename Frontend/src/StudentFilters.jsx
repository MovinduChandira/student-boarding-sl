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
    <div className="app-bg min-h-screen text-slate-900">
      <div className="mx-auto max-w-7xl px-5 py-6 md:px-8">
        {/* Header */}
        <header className="glass-blue mb-8 flex flex-wrap items-center gap-5 rounded-2xl px-5 py-3 text-white">
          <Link to="/test-student">
            <img
              src="/images/logo.png"
              alt="Boarding.lk"
              className="w-36 object-contain"
            />
          </Link>

          <label className="flex min-w-[200px] flex-1 items-center gap-3 rounded-xl bg-white/95 px-4 py-2.5 text-slate-900 shadow-inner">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by university or location"
              className="w-full bg-transparent text-slate-900 outline-none placeholder:text-slate-400"
            />
            <FiSearch className="text-blue-600" />
          </label>
        </header>

        {/* Title and sorting */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold text-slate-900">
            Explore{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              Filters
            </span>
          </h1>

          <label className="flex items-center gap-3 text-sm font-bold text-slate-700">
            <span>Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-xs outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              <option value="recommended">Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="nearest">Nearest First</option>
            </select>
          </label>
        </div>

        {usingDemoData && (
          <p className="glass-subtle mb-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
            Showing sample listings for frontend testing.
          </p>
        )}

        {/* MAIN CONTENT */}
        <div className="grid items-start gap-6 md:grid-cols-[270px_minmax(0,1fr)]">
          <SearchFilters filters={filters} setFilters={setFilters} />

          <section className="min-w-0 space-y-4">
            {loading && <p className="text-slate-600">Loading listings...</p>}

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
                {error}
              </div>
            )}

            <p className="text-sm font-semibold text-blue-700">
              {results.length} boarding listings found
            </p>

            {!loading && !error && results.length === 0 && (
              <div className="glass-card rounded-2xl p-8 text-slate-600">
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
                  className="glass-card relative flex flex-col gap-5 rounded-2xl p-4 transition hover:border-blue-300 sm:flex-row"
                >
                  <img
                    src={listing.img}
                    alt={listing.title || listing.type}
                    className="h-44 w-full rounded-xl object-cover sm:h-40 sm:w-44"
                  />

                  <div className="min-w-0 flex-1">
                    <h3 className="pr-10 text-xl font-bold text-slate-900">
                      {listing.title || listing.type}
                    </h3>

                    <p className="mt-1.5 text-lg font-extrabold text-blue-600">
                      {listing.price}
                    </p>

                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                      <FiMapPin className="shrink-0 text-blue-600" />
                      {listing.place}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {getDistance(listing) !== Infinity
                        ? `${getDistance(listing)} km from university`
                        : "Distance unavailable"}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      {facilities.map((facility, index) => (
                        <span
                          key={index}
                          className="glass-subtle flex items-center gap-1 rounded-full px-3 py-1 font-medium text-blue-900"
                        >
                          {facility === "Wi-Fi" && <FiWifi className="text-blue-600" />}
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
                      className="mt-4 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-2 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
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
                    className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-blue-100 bg-blue-50 transition hover:scale-110"
                  >
                    <FiHeart
                      size={18}
                      className={
                        liked ? "fill-rose-500 text-rose-500" : "text-slate-600"
                      }
                    />
                  </button>
                </article>
              );
            })}
          </section>
        </div>

        <div className="mt-8">
          <Link
            to="/test-student"
            className="glass-card inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50"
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
