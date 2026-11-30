import { useEffect, useRef, useState } from "react";

import {
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

import {
  Link,
  useLocation,
} from "react-router-dom";

import DashboardLayout from "./DashboardLayout.jsx";
import ListingCard from "./ListingCard.jsx";

import {
  allListings,
  myListings,
} from "./listingsData.js";

import { listingsApi } from "./api.js";

export default function OwnerHome() {
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(allListings);
  const [mine, setMine] = useState(myListings);

  useEffect(() => {
    listingsApi
      .getAll()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setAll(data);
      })
      .catch(() => {});

    listingsApi
      .getMyListings()
      .then((data) => {
        if (Array.isArray(data)) setMine(data);
      })
      .catch(() => {});
  }, []);

  const scroller = useRef(null);
  const q = query.trim().toLowerCase();
  const match = (l) => `${l.type || ""} ${l.place || ""}`.toLowerCase().includes(q);
  const visibleMine = mine.filter(match);
  const visibleAll = all.filter(match);

  const isTesting =
    location.pathname.startsWith("/test-");

  const [query, setQuery] = useState("");

  const [all, setAll] = useState(
    isTesting ? allListings : []
  );

  const [mine, setMine] = useState(
    isTesting ? myListings : []
  );

  const [allLoading, setAllLoading] =
    useState(true);

  const [mineLoading, setMineLoading] =
    useState(true);

  const [allError, setAllError] =
    useState("");

  const [mineError, setMineError] =
    useState("");

  const [allDemo, setAllDemo] =
    useState(isTesting);

  const [mineDemo, setMineDemo] =
    useState(isTesting);

  // ====================================
  // AMASHA'S BACKEND API CONNECTIONS
  // ====================================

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

    // GET ALL APPROVED LISTINGS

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
        if (active) {
          setAllLoading(false);
        }
      });

    // GET OWNER'S OWN LISTINGS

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
          setMineError(
            "Unable to load your listings."
          );
        }
      })
      .finally(() => {
        if (active) {
          setMineLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isTesting]);

  // ====================================
  // SEARCH FUNCTIONALITY
  // ====================================

  const scroller = useRef(null);

  const q = query.trim().toLowerCase();

  const match = (listing) =>
    `${listing.title || ""} ${listing.type || ""} ${listing.place || ""}`
      .toLowerCase()
      .includes(q);

  const visibleMine = mine.filter(match);

  const visibleAll = all.filter(match);

  // ====================================
  // HORIZONTAL SCROLLING
  // ====================================

  const scrollBy = (dir) =>
    scroller.current?.scrollBy({
      left: dir * 280,
      behavior: "smooth",
    });

  return (
    <DashboardLayout role="owner">

      {/* SEARCH BAR */}

      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex max-w-[900px] flex-wrap gap-4"
      >

        <label className="flex min-w-[220px] flex-1 items-center gap-3 rounded-lg border border-black bg-white px-4 py-2.5">

          <FiSearch className="shrink-0 text-2xl text-black" />

          <input
            value={query}
            onChange={(e) =>
              setQuery(e.target.value)
            }
            placeholder="Search my listing or general listings...."
            aria-label="Search listings"
            className="w-full text-lg text-gray-800 outline-none placeholder:text-gray-500"
          />

        </label>

        <button
          type="submit"
          className="rounded-lg border border-[#1B73C4] bg-[#2F7FD0] px-8 py-2.5 text-lg font-bold text-white hover:bg-[#2569b0]"
        >
          Search Listings
        </button>

      </form>

      {/* ====================================
          MY LISTINGS
      ==================================== */}

      <div className="mb-5 mt-12 flex flex-wrap items-center justify-between gap-4">

        <h2 className="text-4xl font-bold text-[#E5B95C]">
          My Listings
        </h2>

        <div className="flex items-center gap-4">

          {/* ADD NEW LISTING */}

          <Link
            to="/create-listing"
            className="bg-[#2F7FD0] px-5 py-2 text-lg font-semibold text-white hover:bg-[#2569b0]"
          >
            + Add New Listings
          </Link>

          {/* PREVIOUS BUTTON */}

          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label="Previous listings"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9D9D9] text-black hover:bg-white"
          >
            <FiChevronLeft size={24} />

          </button>

          {/* NEXT BUTTON */}

          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label="Next listings"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9D9D9] text-black hover:bg-white"
          >

            <FiChevronRight size={24} />

          </button>

        </div>

      </div>

      {visibleMine.length === 0 ? (
        <p className="text-lg">You have no listings matching this search.</p>
      ) : (
        <div ref={scroller} className="flex gap-6 overflow-x-auto pb-2">
          {visibleMine.map((l) => <ListingCard key={l.id} item={l} variant="mine" />)}
        </div>
      )}

      {/* All Listings */}
      <h2 className="mb-6 mt-14 text-4xl font-bold text-[#E5B95C]">All Listings</h2>
      {visibleAll.length === 0 ? (
        <p className="text-lg">No listings match your search. Try a different location or room type.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleAll.map((l) => <ListingCard key={l.id} item={l} />)}
        </div>
      )}
      )}

      {mineError && (
        <p className="mb-4">
          {mineError}
        </p>
      )}

      {/* MY LISTING CARDS */}

      {visibleMine.length === 0 ? (

        !mineLoading &&
        !mineError && (
          <p className="text-lg">
            You have no listings matching this search.
          </p>
        )

      ) : (

        <div
          ref={scroller}
          className="flex gap-6 overflow-x-auto pb-2"
        >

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

      {/* ====================================
          ALL LISTINGS
      ==================================== */}

      <h2 className="mb-6 mt-14 text-4xl font-bold text-[#E5B95C]">
        All Listings
      </h2>

      {allDemo && (
        <p className="mb-4 text-sm text-white/80">
          Showing sample listings for frontend testing.
        </p>
      )}

      {allLoading && (
        <p className="mb-4">
          Loading listings...
        </p>
      )}

      {allError && (
        <p className="mb-4">
          {allError}
        </p>
      )}

      {/* ALL LISTING CARDS */}

      {visibleAll.length === 0 ? (

        !allLoading &&
        !allError && (
          <p className="text-lg">
            No listings match your search.
            Try a different location or room type.
          </p>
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
