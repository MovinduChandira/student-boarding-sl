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
        className="flex max-w-[900px] flex-wrap gap-3"
      >
        <label className="glass-panel flex min-w-[220px] flex-1 items-center gap-3 rounded-2xl px-4 py-3 text-slate-900">
          <FiSearch className="shrink-0 text-xl text-blue-600" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search my listing or general listings..."
            aria-label="Search listings"
            className="w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>
        <button
          type="submit"
          className="rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 px-7 py-3 text-base font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
        >
          Search Listings
        </button>
      </form>

      <div className="mb-6 mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Owner Portfolio
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
            My{" "}
            <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
              Listings
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={isTesting ? "/test-create-listing" : "/create-listing"}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
          >
            + Add New Listings
          </Link>
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Previous listings"
            className="glass-card flex h-10 w-10 items-center justify-center rounded-full text-blue-600 transition hover:bg-blue-600 hover:text-white"
          >
            <FiChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Next listings"
            className="glass-card flex h-10 w-10 items-center justify-center rounded-full text-blue-600 transition hover:bg-blue-600 hover:text-white"
          >
            <FiChevronRight size={20} />
          </button>
        </div>
      </div>

      {mineDemo && (
        <p className="glass-subtle mb-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
          Showing sample listings for frontend testing.
        </p>
      )}
      {mineLoading && <p className="mb-4 text-slate-600">Loading listings...</p>}
      {mineError && (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {mineError}
        </p>
      )}

      {visibleMine.length === 0 ? (
        !mineLoading &&
        !mineError && (
          <div className="glass-card rounded-2xl p-6 text-base text-slate-600">
            You have no listings matching this search.
          </div>
        )
      ) : (
        <div ref={scroller} className="flex gap-6 overflow-x-auto pb-3">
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

      <div className="mb-6 mt-12">
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Marketplace Feed
        </p>
        <h2 className="mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
          All{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Listings
          </span>
        </h2>
      </div>

      {allDemo && (
        <p className="glass-subtle mb-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
          Showing sample listings for frontend testing.
        </p>
      )}
      {allLoading && <p className="mb-4 text-slate-600">Loading listings...</p>}
      {allError && (
        <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {allError}
        </p>
      )}

      {visibleAll.length === 0 ? (
        !allLoading &&
        !allError && (
          <div className="glass-card rounded-2xl p-6 text-base text-slate-600">
            No listings match your search. Try a different location or room type.
          </div>
        )
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
