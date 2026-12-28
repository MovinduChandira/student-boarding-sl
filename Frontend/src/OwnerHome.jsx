import { useEffect, useRef, useState } from "react";
import { FiSearch, FiChevronLeft, FiChevronRight, FiSliders } from "react-icons/fi";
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
  const matchesSearch = (listing) => {
    if (!normalizedQuery) return true;
    const fac = Array.isArray(listing.facilities) ? listing.facilities.join(" ") : "";
    const gen = Array.isArray(listing.genders)
      ? listing.genders.join(" ")
      : String(listing.genders || "");
    return `${listing.title || ""} ${listing.type || ""} ${listing.place || ""} ${listing.description || ""} ${fac} ${gen}`
      .toLowerCase()
      .includes(normalizedQuery);
  };

  const filtersPath = `${isTesting ? "/test-owner-filters" : "/owner-filters"}${
    normalizedQuery ? `?q=${encodeURIComponent(query.trim())}` : ""
  }`;

  const visibleMine = mine.filter(matchesSearch);
  const visibleAll = all.filter(matchesSearch);

  const scrollBy = (direction) =>
    scroller.current?.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });

  const emptyBox =
    "rounded-lg border border-[#C4C6CF]/60 bg-white p-5 text-sm text-[#43474E]";
  const errorBox =
    "mb-3 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700";
  const noteClass =
    "mb-3 inline-block rounded bg-[#ECEEF1] px-3 py-1.5 text-xs font-semibold text-[#43474E]";
  const circleBtn =
    "flex h-9 w-9 items-center justify-center rounded-full border border-[#C4C6CF]/60 bg-white text-[#43474E] shadow-sm transition hover:border-[#00152F]/40 hover:text-[#00152F]";

  // Search bar shown in the top band of the page, as in the design
  const searchBar = (
    <form
      onSubmit={(event) => event.preventDefault()}
      className="flex items-center gap-2.5"
    >
      <label className="relative flex-1">
        <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-[#43474E]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search my listings or general listings..."
          aria-label="Search listings"
          className="w-full rounded-full border border-[#C4C6CF]/60 bg-[#F2F4F7] py-2 pl-10 pr-4 text-base text-[#191C1E] outline-none transition-colors placeholder:text-[#43474E] focus:border-[#00152F] focus:bg-white focus:ring-1 focus:ring-[#00152F]"
        />
      </label>
      <button
        type="submit"
        className="shrink-0 rounded-full bg-[#00152F] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0F2A4A]"
      >
        Search Listings
      </button>
      <Link
        to={filtersPath}
        className="flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#C4C6CF] bg-white px-4 py-2 text-sm font-semibold text-[#00152F] transition hover:bg-[#F2F4F7]"
      >
        <FiSliders size={15} />
        Filters
      </Link>
    </form>
  );

  return (
    <DashboardLayout role="owner" header={searchBar}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-bold text-[#191C1E]">My Listings</h2>
            <span className="rounded-full bg-[#ECEEF1] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#43474E]">
              {mine.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to={isTesting ? "/test-create-listing" : "/create-listing"}
            className="rounded-full bg-[#00152F] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0F2A4A]"
          >
            + Add New Listing
          </Link>
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Previous listings"
            className={circleBtn}
          >
            <FiChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Next listings"
            className={circleBtn}
          >
            <FiChevronRight size={18} />
          </button>
        </div>
      </div>

      {mineDemo && (
        <p className={noteClass}>
          Showing sample listings for frontend testing.
        </p>
      )}
      {mineLoading && <p className="mb-3 text-sm text-[#43474E]">Loading listings...</p>}
      {mineError && <p className={errorBox}>{mineError}</p>}

      {visibleMine.length === 0 ? (
        !mineLoading &&
        !mineError && (
          <div className={emptyBox}>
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

      <div className="mb-4 mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#191C1E]">All Listings</h2>
        </div>
        <Link
          to={filtersPath}
          className="inline-flex items-center gap-1 text-sm font-bold text-[#00152F] hover:underline"
        >
          View All <span aria-hidden="true">→</span>
        </Link>
      </div>

      {allDemo && (
        <p className={noteClass}>
          Showing sample listings for frontend testing.
        </p>
      )}
      {allLoading && <p className="mb-3 text-sm text-[#43474E]">Loading listings...</p>}
      {allError && <p className={errorBox}>{allError}</p>}

      {visibleAll.length === 0 ? (
        !allLoading &&
        !allError && (
          <div className={emptyBox}>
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