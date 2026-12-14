import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { FiSearch, FiArrowLeft } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import ListingCard from "./ListingCard.jsx";
import SearchFilters, { DEFAULT_FILTERS } from "./SearchFilters.jsx";
import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";

function normalizeFacility(value) {
  const s = String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (s === "wifi") return "wifi";
  if (s === "food" || s === "meals" || s === "mealprovided" || s === "mealsincluded") return "meal";
  return s;
}

function getPrice(listing) {
  if (listing.rent != null && Number.isFinite(Number(listing.rent))) {
    return Number(listing.rent);
  }
  if (typeof listing.price === "number" && Number.isFinite(listing.price)) {
    return listing.price;
  }
  const value = String(listing.price ?? "").replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return value ? Number(value[0]) : Infinity;
}

function getDistance(listing) {
  if (listing.distanceKm == null || listing.distanceKm === "") return Infinity;
  const distance = Number(listing.distanceKm);
  return Number.isFinite(distance) ? distance : Infinity;
}

function matchesGenderPreference(listingGenders, selectedGenders) {
  if (!selectedGenders || selectedGenders.length === 0) return true;
  if (Array.isArray(listingGenders)) {
    return selectedGenders.some((g) =>
      listingGenders.some((lg) => String(lg).toLowerCase() === g.toLowerCase())
    );
  }
  const raw = String(listingGenders || "").trim().toLowerCase();
  if (!raw || raw === "any") return true;
  return selectedGenders.some((g) => raw.includes(g.toLowerCase()));
}

export default function StudentFilters({ role = "student" }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isOwner = role === "owner";

  const isTesting =
    import.meta.env.DEV && location.pathname.startsWith("/test-");

  const homePath = isOwner
    ? isTesting
      ? "/test-owner"
      : "/owner-home"
    : isTesting
    ? "/test-student"
    : "/student-home";

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [sortBy, setSortBy] = useState("recommended");

  const [listings, setListings] = useState(isTesting ? allListings : []);
  const [loading, setLoading] = useState(!isTesting);
  const [error, setError] = useState("");
  const [usingDemoData, setUsingDemoData] = useState(isTesting);

  useEffect(() => {
    let active = true;

    if (isTesting) {
      setListings(allListings);
      setUsingDemoData(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setUsingDemoData(false);

    listingsApi
      .getAll()
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data)) throw new Error("Unexpected listing data.");
        setListings(data);
      })
      .catch(() => {
        if (!active) return;
        setListings([]);
        setError("Unable to load listings. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  const results = listings
    .filter((listing) => {
      const q = query.trim().toLowerCase();
      const facText = Array.isArray(listing.facilities) ? listing.facilities.join(" ") : "";
      const matchesSearch =
        !q ||
        `${listing.title || ""} ${listing.type || ""} ${listing.place || ""} ${listing.description || ""} ${facText}`
          .toLowerCase()
          .includes(q);

      const matchesArea =
        !filters.area ||
        filters.area === "All Areas" ||
        String(listing.place || "").toLowerCase().includes(filters.area.toLowerCase());

      const matchesRoom =
        filters.roomTypes.length === 0 ||
        filters.roomTypes.some((rt) =>
          String(listing.type || "").toLowerCase().includes(rt.toLowerCase()) ||
          (rt === "Private Annex" && String(listing.type || "").toLowerCase().includes("annex"))
        );

      const priceVal = getPrice(listing);
      const matchesRent =
        filters.maxRent >= DEFAULT_FILTERS.maxRent || priceVal <= filters.maxRent;

      const distance = getDistance(listing);
      const matchesDistance =
        distance === Infinity
          ? filters.distance === DEFAULT_FILTERS.distance
          : distance <= filters.distance;

      const matchesGender = matchesGenderPreference(listing.genders, filters.genders);

      const listingFacs = Array.isArray(listing.facilities)
        ? listing.facilities.map(normalizeFacility)
        : [];
      const matchesFacilities =
        filters.facilities.length === 0 ||
        filters.facilities.every((f) => listingFacs.includes(normalizeFacility(f)));

      return (
        matchesSearch &&
        matchesArea &&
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
    <DashboardLayout role={role}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        {/* Top Search & Back Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={homePath}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C4C6CF] bg-white px-4 py-2 text-xs font-semibold text-[#00152F] transition hover:bg-[#F2F4F7]"
            >
              <FiArrowLeft />
              Back
            </Link>
            <h1 className="text-xl font-bold text-[#191C1E]">Search &amp; Filters</h1>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#43474E]">
            <span>Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-xs font-semibold text-[#191C1E] outline-none focus:border-[#00152F]"
            >
              <option value="recommended">Recommended</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="nearest">Nearest First</option>
            </select>
          </label>
        </div>

        {/* Search input */}
        <label className="relative flex items-center">
          <FiSearch
            size={16}
            className="pointer-events-none absolute left-4 text-[#43474E]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by location, title, room type, or facility..."
            aria-label="Search listings"
            className="w-full rounded-full border border-[#C4C6CF] bg-white py-2.5 pl-11 pr-4 text-sm text-[#191C1E] outline-none placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
          />
        </label>

        {usingDemoData && (
          <p className="inline-block self-start rounded-full bg-[#F2F4F7] px-3.5 py-1.5 text-xs font-semibold text-[#43474E]">
            Showing sample listings for frontend testing.
          </p>
        )}

        <div className="grid items-start gap-6 md:grid-cols-[260px_minmax(0,1fr)]">
          <SearchFilters filters={filters} setFilters={setFilters} />

          <section className="min-w-0">
            <p className="mb-4 text-xs font-semibold text-[#43474E]">
              <span className="font-bold tabular-nums text-[#00152F]">{results.length}</span>{" "}
              boarding {results.length === 1 ? "listing" : "listings"} found
            </p>

            {loading && (
              <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-6 text-sm text-[#43474E]">
                Loading listings...
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-8 text-center text-sm text-[#43474E]">
                No listings match your selected filters. Try clearing some filters.
              </div>
            )}

            {!loading && !error && results.length > 0 && (
              <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((listing) => (
                  <ListingCard key={listing.id} item={listing} role={role} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
