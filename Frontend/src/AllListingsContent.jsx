import { useMemo, useState } from "react";
import { MdVerified, MdSearch, MdSearchOff, MdStar } from "react-icons/md";

/*
  Shared "All Listings" content used by BOTH the public page (before sign in)
  and the student page (after sign in), so they always look and filter the same.
  Only the page frame and the card buttons differ, via the props below.

  Props:
    listings        array of listings (sample-data or API shape)
    renderActions   (item) => the two buttons in the card footer
    renderOverlay   (item) => optional element on the photo (e.g. a heart)
    formatPrice     (item) => optional price text (default: the listing's own)
    summarySuffix   text after "...Nugegoda"
    loading, error  hide the empty state while loading or after an error
*/

export const primaryBtn =
  "inline-flex items-center justify-center py-2 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-150";
export const outlineBtn =
  "inline-flex items-center justify-center py-2 rounded-[10px] border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-150";

const chips = [
  { key: "all", label: "All Listings" },
  { key: "single", label: "Single Room" },
  { key: "shared", label: "Shared Room" },
  { key: "annex", label: "Private Annex" },
  { key: "Girls Only", label: "Girls Only" },
  { key: "Boys Only", label: "Boys Only" },
];

const fieldCls =
  "rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

// Works with both the sample-data shape and the API shape.
const nameOf = (l) => l.name || l.title || "";
const placeOf = (l) => l.location || l.place || "";
const roomOf = (l) => `${l.room || l.type || ""}`.toLowerCase();
const imgOf = (l) => l.img || l.image || l.imageUrl || "";
export const priceOf = (l) => {
  // Takes the first number, so "Rs. 16,000/ month" becomes 16000.
  const m = String(l.price ?? "").match(/\d[\d,]*(\.\d+)?/);
  const n = m ? Number(m[0].replace(/,/g, "")) : 0;
  return Number.isNaN(n) ? 0 : n;
};
const priceTextOf = (l) =>
  typeof l.price === "string" && l.price.trim()
    ? l.price
    : `Rs. ${priceOf(l).toLocaleString()}/ month`;

// Sample data has `gender` (text); your listings have `genders` (array).
export const genderOf = (l) => {
  if (l.gender) return l.gender;
  if (Array.isArray(l.genders) && l.genders.length) {
    const male = l.genders.includes("Male");
    const female = l.genders.includes("Female");
    if (male && female) return "Any Gender";
    if (female) return "Girls Only";
    if (male) return "Boys Only";
  }
  return "";
};

// Sample data has `distanceMeters`; your listings have `distanceKm`.
const distanceMetersOf = (l) => {
  if (Number.isFinite(Number(l.distanceMeters))) return Number(l.distanceMeters);
  if (l.distanceKm != null && Number.isFinite(Number(l.distanceKm))) {
    return Number(l.distanceKm) * 1000;
  }
  return Number.MAX_SAFE_INTEGER;
};
export const distanceTextOf = (l) =>
  l.distance ||
  (l.distanceKm != null ? `${l.distanceKm} km from USJ` : "");

export default function AllListingsContent({
  listings = [],
  renderActions,
  renderOverlay,
  formatPrice,
  summarySuffix = ".",
  loading = false,
  error = "",
}) {
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = listings.filter((item) => {
      if (cat === "Girls Only" || cat === "Boys Only") {
        if (genderOf(item) !== cat) return false;
      } else if (cat !== "all" && !roomOf(item).includes(cat)) {
        return false;
      }
      if (
        q &&
        !`${nameOf(item)} ${roomOf(item)} ${placeOf(item)}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sort === "price-asc") out.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sort === "price-desc") out.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sort === "distance") out.sort((a, b) => distanceMetersOf(a) - distanceMetersOf(b));
    else out.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return out;
  }, [listings, cat, query, sort]);

  return (
    <div className="flex flex-col gap-8">
      {/* Page header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-2 text-body-sm text-light-primary font-label">
            <MdVerified className="text-title-md text-gold-accent" aria-hidden="true" />
            <span>University of Sri Jayewardenepura Directory</span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">All Boarding Listings</h1>
          <p className="text-body-md text-light-on-surface-variant">
            Browse <span className="font-numeric font-semibold text-light-primary tabular-nums">{list.length}</span> verified boarding places across Wijerama, Gangodawila, and Nugegoda{summarySuffix}
          </p>
        </div>

        <div className="flex w-full items-center gap-2 lg:w-auto">
          <div className="relative flex min-w-0 flex-1 items-center lg:w-64 lg:flex-none">
            <MdSearch className="absolute left-3 text-light-on-surface-variant text-title-md" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or road..."
              aria-label="Search listings"
              className={`${fieldCls} w-full pl-9`}
            />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort listings" className={`${fieldCls} shrink-0`}>
            <option value="featured">Featured First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="distance">Closest to USJ</option>
          </select>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCat(c.key)}
            aria-pressed={cat === c.key}
            className={`px-4 py-1.5 rounded-full font-label text-label-md transition-colors duration-150 ${cat === c.key
              ? "bg-light-primary text-light-on-primary"
              : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary"
              }`}
          >
            {c.label}
            {c.key === "all" ? ` (${listings.length})` : ""}
          </button>
        ))}
      </div>

      {/* Grid */}
      {list.length === 0 ? (
        !loading &&
        !error && (
          <div className="bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 p-12 text-center flex flex-col items-center gap-2">
            <MdSearchOff className="text-display-lg text-light-outline" aria-hidden="true" />
            <h2 className="font-headline text-title-lg text-light-on-surface">No boarding listings match your filter</h2>
            <p className="text-body-md text-light-on-surface-variant">Try clearing your search keyword or switching back to All Listings.</p>
          </div>
        )
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {list.map((item) => (
            <article key={item.id} className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 shadow-sm overflow-hidden flex flex-col h-full">
              <div className="relative h-40 bg-light-surface-container">
                {imgOf(item) && (
                  <img src={imgOf(item)} alt={nameOf(item)} className="w-full h-full object-cover" />
                )}
                {renderOverlay && renderOverlay(item)}
                {item.featured ? (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">Featured</span>
                ) : (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] font-label text-label-md">Verified</span>
                )}
              </div>

              <div className="p-4 flex flex-col gap-1.5 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-[17px] leading-[22px] font-semibold text-light-on-surface">{nameOf(item)}</h2>
                    <p className="text-body-sm text-light-on-surface-variant">{placeOf(item)}</p>
                  </div>
                  {item.rating && (
                    <span className="inline-flex items-center gap-0.5 font-numeric text-label-md text-light-on-surface shrink-0 tabular-nums">
                      <MdStar className="text-gold-accent text-title-md" aria-hidden="true" />
                      {item.rating}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between pt-1">
                  <span className="font-numeric text-[15px] leading-[21px] text-light-primary font-semibold tabular-nums">{formatPrice ? formatPrice(item) : priceTextOf(item)}</span>
                  {distanceTextOf(item) && (
                    <span className="font-numeric text-body-sm text-light-on-surface-variant tabular-nums">{distanceTextOf(item)}</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {(item.roomLabel || item.type) && (
                    <span className="px-2 py-0.5 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant text-label-md">{item.roomLabel || item.type}</span>
                  )}
                  {genderOf(item) && (
                    <span className="px-2 py-0.5 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant text-label-md">{genderOf(item)}</span>
                  )}
                  {item.bedsLeft != null && (
                    <span className="px-2 py-0.5 rounded-[6px] bg-[#DCFCE7] text-[#14532D] text-label-md tabular-nums">
                      {item.bedsLeft} bed{item.bedsLeft > 1 ? "s" : ""} left
                    </span>
                  )}
                </div>

                <footer className="pt-3 mt-auto border-t border-light-outline-variant/40 grid grid-cols-2 gap-2">
                  {renderActions(item)}
                </footer>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}