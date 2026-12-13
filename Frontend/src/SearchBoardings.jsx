import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MdVerified, MdStar, MdFavorite, MdFavoriteBorder, MdSearchOff } from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { ROUTES } from "./publicRoutes";
import { publicListings } from "./publicSampleData";

/* Sample data lives in publicSampleData.js (shared with the other public pages). */
const listings = publicListings.map((l) => ({ ...l, image: l.img, distance: l.distanceMeters }));

const facilityOptions = [
  { value: "Wi-Fi", label: "Wi-Fi" },
  { value: "Attached Bath", label: "Attached Bathroom" },
  { value: "Meals", label: "Meals Included" },
  { value: "Kitchen", label: "Kitchen Access" },
  { value: "Security", label: "CCTV Security" },
];

const selectCls =
  "w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none";

export default function SearchBoardings() {
  // Filters from the home page search bar arrive as ?location=&price=&roomType=
  const [params] = useSearchParams();
  const initial = {
    location: params.get("location") || "all",
    price: params.get("price") || "any",
    room: params.get("roomType") || "all",
    gender: "all",
    sort: "featured",
    facilities: [],
  };

  const [filters, setFilters] = useState(initial);
  const [wishlist, setWishlist] = useState([]);

  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const reset = () =>
    setFilters({ location: "all", price: "any", room: "all", gender: "all", sort: "featured", facilities: [] });
  const toggleFacility = (value) =>
    setFilters((f) => ({
      ...f,
      facilities: f.facilities.includes(value) ? f.facilities.filter((x) => x !== value) : [...f.facilities, value],
    }));
  const toggleWish = (id) =>
    setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));

  const results = useMemo(() => {
    const maxPrice = filters.price === "any" ? Infinity : Number(filters.price);
    const list = listings.filter((item) => {
      if (item.price > maxPrice) return false;
      if (filters.location !== "all" && item.area !== filters.location) return false;
      if (filters.room !== "all" && item.room !== filters.room) return false;
      if (filters.gender !== "all" && item.gender !== filters.gender) return false;
      return filters.facilities.every((f) => item.facilities.includes(f));
    });
    if (filters.sort === "price-low") list.sort((a, b) => a.price - b.price);
    if (filters.sort === "distance") list.sort((a, b) => a.distance - b.distance);
    if (filters.sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [filters]);

  return (
    <PublicLayout active="search">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Boardings Near University of Sri Jayewardenepura
            </h1>
            <p className="text-body-md text-light-on-surface-variant mt-1">
              Showing <span className="font-numeric font-semibold text-light-primary tabular-nums">{results.length}</span> verified accommodations in Wijerama, Gangodawila, and Nugegoda
            </p>
          </div>
          <label className="flex items-center gap-2">
            <span className="font-label text-label-md text-light-on-surface-variant">Sort by:</span>
            <select value={filters.sort} onChange={(e) => set("sort", e.target.value)} className={`${selectCls} w-auto`}>
              <option value="featured">Recommended</option>
              <option value="price-low">Price: Low to High</option>
              <option value="distance">Closest to Campus</option>
              <option value="rating">Highest Rated</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Filters */}
          <aside className="lg:col-span-3 bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 p-6 flex flex-col gap-6">
            <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant/40">
              <h2 className="font-headline text-title-lg text-light-on-surface">Filters</h2>
              <button type="button" onClick={reset} className="font-label text-label-md text-light-primary hover:underline">Reset All</button>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Location</span>
              <select value={filters.location} onChange={(e) => set("location", e.target.value)} className={selectCls}>
                <option value="all">All Areas</option>
                <option value="wijerama">Wijerama</option>
                <option value="gangodawila">Gangodawila</option>
                <option value="nugegoda">Nugegoda</option>
                <option value="maharagama">Maharagama</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Max Monthly Rent</span>
              <select value={filters.price} onChange={(e) => set("price", e.target.value)} className={selectCls}>
                <option value="any">Any Price</option>
                <option value="15000">Up to Rs. 15,000</option>
                <option value="20000">Up to Rs. 20,000</option>
                <option value="22000">Up to Rs. 22,000</option>
                <option value="25000">Up to Rs. 25,000</option>
                <option value="30000">Up to Rs. 30,000</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Room Type</span>
              <select value={filters.room} onChange={(e) => set("room", e.target.value)} className={selectCls}>
                <option value="all">All Types</option>
                <option value="single">Single Room</option>
                <option value="shared">Shared Room</option>
                <option value="annex">Private Annex</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Gender Preference</span>
              <select value={filters.gender} onChange={(e) => set("gender", e.target.value)} className={selectCls}>
                <option value="all">Any</option>
                <option value="Girls Only">Girls Only</option>
                <option value="Boys Only">Boys Only</option>
                <option value="Any Gender">Any Gender</option>
              </select>
            </label>

            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface">Facilities</span>
              {facilityOptions.map((f) => (
                <label key={f.value} className="inline-flex items-center gap-2 text-body-md text-light-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={filters.facilities.includes(f.value)}
                    onChange={() => toggleFacility(f.value)}
                    className="accent-light-primary"
                  />
                  <span>{f.label}</span>
                </label>
              ))}
            </div>
          </aside>

          {/* Results */}
          <section className="lg:col-span-9">
            {results.length === 0 ? (
              <div className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 p-12 text-center flex flex-col items-center gap-2">
                <MdSearchOff className="text-display-lg text-light-outline" aria-hidden="true" />
                <h3 className="font-headline text-title-lg text-light-on-surface">No matching boarding places</h3>
                <p className="text-body-md text-light-on-surface-variant max-w-md">
                  Try increasing your monthly budget or clearing one of the filters.
                </p>
                <button type="button" onClick={reset} className="mt-2 px-5 py-2.5 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg">
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {results.map((item) => {
                  const wished = wishlist.includes(item.id);
                  return (
                    <article key={item.id} className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 shadow-sm overflow-hidden flex flex-col h-full">
                      <div className="relative aspect-[4/3] bg-light-surface-container">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                          <MdVerified className="text-body-md" aria-hidden="true" />
                          Verified
                        </span>
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">{item.gender}</span>
                      </div>
                      <div className="p-6 flex flex-col gap-2 flex-1">
                        <header className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-headline text-title-lg text-light-on-surface">{item.name}</h3>
                            <p className="text-body-sm text-light-on-surface-variant">{item.location}</p>
                          </div>
                          <div className="inline-flex items-center gap-1 shrink-0">
                            <MdStar className="text-gold-accent text-title-md" aria-hidden="true" />
                            <span className="font-label text-label-md tabular-nums">{item.rating}</span>
                          </div>
                        </header>
                        <div className="flex items-baseline justify-between pt-1">
                          <span className="font-numeric text-title-lg text-light-primary font-semibold tabular-nums">Rs. {item.price.toLocaleString()}/ month</span>
                          <span className="font-numeric text-body-sm text-light-on-surface-variant tabular-nums">{item.distance}m from campus</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="px-2 py-0.5 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant text-label-md">{item.roomLabel}</span>
                          {item.facilities.slice(0, 3).map((f) => (
                            <span key={f} className="px-2 py-0.5 rounded-[6px] bg-light-surface-container-low text-light-on-surface-variant text-label-md">{f}</span>
                          ))}
                        </div>
                        <footer className="pt-4 mt-auto border-t border-light-outline-variant/40 flex items-center justify-between gap-2">
                          <Link
                            to={ROUTES.details(item.id)}
                            className="inline-flex items-center justify-center flex-1 px-4 py-2 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
                          >
                            View Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleWish(item.id)}
                            aria-pressed={wished}
                            aria-label="Save to wishlist"
                            className={`inline-flex items-center justify-center w-10 h-10 rounded-[10px] border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 ${wished ? "text-light-error" : "text-light-primary"}`}
                          >
                            {wished ? <MdFavorite className="text-title-lg" /> : <MdFavoriteBorder className="text-title-lg" />}
                          </button>
                        </footer>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
