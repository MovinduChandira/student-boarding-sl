import { useEffect, useRef, useState } from "react";
import { FiSearch, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Link, useLocation } from "react-router-dom";

import DashboardLayout from "./DashboardLayout.jsx";
import ListingCard from "./ListingCard.jsx";
import { allListings, myListings } from "./listingsData.js";
import { listingsApi } from "./api.js";

export default function OwnerHome() {
  const location = useLocation();
  const scroller = useRef(null);
  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const [query, setQuery] = useState("");
  const [all, setAll] = useState(isTesting ? allListings : []);
  const [mine, setMine] = useState(isTesting ? myListings : []);
  const [allLoading, setAllLoading] = useState(true);
  const [mineLoading, setMineLoading] = useState(true);
  const [allError, setAllError] = useState("");
  const [mineError, setMineError] = useState("");
  const [allDemo, setAllDemo] = useState(isTesting);
  const [mineDemo, setMineDemo] = useState(isTesting);

  useEffect(() => {
    let active = true;

    setAllLoading(true);
    setMineLoading(true);
    setAllError("");
    setMineError("");
    setAll(isTesting ? allListings : []);
    setMine(isTesting ? myListings : []);
    setAllDemo(isTesting);
    setMineDemo(isTesting);

    listingsApi
      .getAll()
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          throw new Error("Unexpected listing data.");
        }
        setAll(data);
        setAllDemo(false);
      })
      .catch(() => {
        if (!active) return;
        if (isTesting) {
          setAll(allListings);
          setAllDemo(true);
        } else {
          setAll([]);
          setAllError("Unable to load listings.");
        }
      })
      .finally(() => {
        if (active) setAllLoading(false);
      });

    listingsApi
      .getMyListings()
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          throw new Error("Unexpected listing data.");
        }
        setMine(data);
        setMineDemo(false);
      })
      .catch(() => {
        if (!active) return;
        if (isTesting) {
          setMine(myListings);
          setMineDemo(true);
        } else {
          setMine([]);
          setMineError("Unable to load your listings.");
        }
      })
      .finally(() => {
        if (active) setMineLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchesSearch = (listing) =>
    `${listing.title || ""} ${listing.type || ""} ${listing.place || ""}`
      .toLowerCase()
      .includes(normalizedQuery);

  const visibleMine = mine.filter(matchesSearch);
  const visibleAll = all.filter(matchesSearch);

  const scrollBy = (direction) =>
    scroller.current?.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });

  return (
    <DashboardLayout role="owner">
      <form
        onSubmit={(event) => event.preventDefault()}
        className="flex max-w-[760px] flex-wrap gap-2.5"
      >
        <label className="glass-panel flex min-w-[200px] flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2 text-[#1E3A5F]">
          <FiSearch className="shrink-0 text-base text-[#5B86C9]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search my listing or general listings..."
            aria-label="Search listings"
            className="w-full bg-transparent text-sm text-[#1E3A5F] outline-none placeholder:text-[#7E99B8]"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl bg-[#5B86C9] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
        >
          Search Listings
        </button>
      </form>

      <div className="mb-4 mt-7 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          My Listings
        </h2>

        <div className="flex items-center gap-2.5">
          <Link
            to={isTesting ? "/test-create-listing" : "/create-listing"}
            className="rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
          >
            + Add New Listings
          </Link>
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Previous listings"
            className="glass-card flex h-8 w-8 items-center justify-center rounded-full text-[#5B86C9] transition hover:bg-[#5B86C9] hover:text-white"
          >
            <FiChevronLeft size={17} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Next listings"
            className="glass-card flex h-8 w-8 items-center justify-center rounded-full text-[#5B86C9] transition hover:bg-[#5B86C9] hover:text-white"
          >
            <FiChevronRight size={17} />
          </button>
        </div>
      </div>

      {mineDemo && (
        <p className="glass-subtle mb-3 inline-block rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#4C75B5]">
          Showing sample listings for frontend testing.
        </p>
      )}
      {mineLoading && <p className="mb-3 text-xs text-[#5B7A9F]">Loading listings...</p>}
      {mineError && (
        <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {mineError}
        </p>
      )}

      {visibleMine.length === 0 ? (
        !mineLoading &&
        !mineError && (
          <div className="glass-card rounded-2xl p-5 text-sm text-[#5B7A9F]">
            You have no listings matching this search.
          </div>
        )
      ) : (
        <div ref={scroller} className="flex gap-4 overflow-x-auto pb-2.5">
          {visibleMine.map((listing) => (
            <ListingCard
              key={listing.id}
              item={listing}
              variant="mine"
              role="owner"
            />
          ))}
        </div>
      )}

      <div className="mb-4 mt-8">
        <h2 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          All Listings
        </h2>
      </div>

      {allDemo && (
        <p className="glass-subtle mb-3 inline-block rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#4C75B5]">
          Showing sample listings for frontend testing.
        </p>
      )}
      {allLoading && <p className="mb-3 text-xs text-[#5B7A9F]">Loading listings...</p>}
      {allError && (
        <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {allError}
        </p>
      )}

      {visibleAll.length === 0 ? (
        !allLoading &&
        !allError && (
          <div className="glass-card rounded-2xl p-5 text-sm text-[#5B7A9F]">
            No listings match your search. Try a different location or room type.
          </div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAll.map((listing) => (
            <ListingCard
              key={listing.id}
              item={listing}
              role="owner"
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
