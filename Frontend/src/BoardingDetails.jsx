import { useEffect, useState } from "react";

import {
  Link,
  useParams,
  useLocation,
} from "react-router-dom";

import {
  FiSearch,
  FiMapPin,
  FiWifi,
  FiPhone,
  FiUser,
  FiCheckCircle,
  FiArrowLeft,
} from "react-icons/fi";

import { allListings } from "./listingsData.js";
import { listingsApi } from "./api.js";
import { Footer } from "./App.jsx";
import { owners } from "./ownersData.js";

import {
  isOwnerVerified,
} from "./ownerVerificationStorage.js";

export default function BoardingDetails() {
  const { id } = useParams();
  const location = useLocation();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const isOwner =
    location.pathname.startsWith("/owner-boarding-details/") ||
    location.pathname.startsWith("/test-owner-boarding-details/");

  const homePath = isOwner
    ? isTesting
      ? "/test-owner"
      : "/owner-home"
    : isTesting
      ? "/test-student"
      : "/student-home";

  const detailsPath = isOwner
    ? isTesting
      ? "/test-owner-boarding-details"
      : "/owner-boarding-details"
    : isTesting
      ? "/test-boarding-details"
      : "/boarding-details";

  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [usingDemoData, setUsingDemoData] =
    useState(isTesting);

  const [selectedImage, setSelectedImage] =
    useState(null);

  const [query, setQuery] = useState("");

  const [, setVerificationVersion] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");
    setListings(isTesting ? allListings : []);
    setUsingDemoData(isTesting);

    listingsApi
      .getAll()
      .then((data) => {
        if (!active) return;

        if (!Array.isArray(data)) {
          throw new Error("Unexpected listing data.");
        }

        setListings(data);
        setUsingDemoData(false);
      })
      .catch(() => {
        if (!active) return;

        if (isTesting) {
          setListings(allListings);
          setUsingDemoData(true);
        } else {
          setListings([]);
          setError("Unable to load boarding details.");
        }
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

  useEffect(() => {
    if (!isTesting) return;

    const refreshVerification = () => {
      setVerificationVersion((previous) => previous + 1);
    };

    window.addEventListener("storage", refreshVerification);
    window.addEventListener("focus", refreshVerification);

    return () => {
      window.removeEventListener("storage", refreshVerification);
      window.removeEventListener("focus", refreshVerification);
    };
  }, [isTesting]);

  const listing = listings.find(
    (item) => String(item.id) === String(id)
  );

  if (loading) {
    return (
      <div className="app-bg min-h-screen p-10 text-slate-900">
        <div className="glass-panel mx-auto max-w-xl rounded-2xl p-8 text-center">
          <h1 className="text-2xl font-bold text-blue-700">
            Loading boarding details...
          </h1>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="app-bg min-h-screen p-10 text-slate-900">
        <div className="glass-panel mx-auto max-w-xl rounded-2xl p-8">
          <h1 className="text-3xl font-bold text-slate-900">
            {error || "Boarding not found"}
          </h1>

          <Link
            to={homePath}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-2.5 text-sm font-bold text-white"
          >
            <FiArrowLeft />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const owner =
    isTesting && usingDemoData
      ? owners.find(
          (item) =>
            String(item.id) === String(listing.ownerId)
        )
      : null;

  const ownerVerified = owner
    ? isOwnerVerified(owner.id)
    : false;

  const gallery = [
    ...new Set(
      [
        listing.img,
        listing.image,
        ...(Array.isArray(listing.images)
          ? listing.images
          : []),
      ].filter(
        (image) =>
          typeof image === "string" && image.trim()
      )
    ),
  ];

  const mainImage =
    selectedImage?.id === listing.id &&
    gallery.includes(selectedImage.src)
      ? selectedImage.src
      : gallery[0];

  const facilities = Array.isArray(listing.facilities)
    ? listing.facilities
    : [];

  const similarListings = listings
    .filter(
      (item) =>
        String(item.id) !== String(listing.id)
    )
    .sort(
      (a, b) =>
        Number(b.type === listing.type) -
        Number(a.type === listing.type)
    )
    .slice(0, 3);

  const searchResults = query.trim()
    ? listings.filter((item) =>
        `${item.title || ""} ${item.type || ""} ${item.place || ""}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      )
    : [];

  const mapLocation = encodeURIComponent(
    `${listing.place || ""}, Sri Lanka`
  );

  return (
    <div className="app-bg min-h-screen text-slate-900">
      <div className="mx-auto max-w-[1500px] px-5 py-6 md:px-8">
        {/* HEADER */}
        <header className="glass-blue relative mb-8 flex flex-wrap items-center gap-5 rounded-2xl px-5 py-3 text-white">
          <Link to={homePath}>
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

          {query.trim() && (
            <div className="glass-panel absolute left-0 right-0 top-full z-20 mt-2 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-2xl">
              {searchResults.length === 0 && (
                <p className="p-3 text-sm text-slate-500">No listings found.</p>
              )}

              {searchResults.map((item) => (
                <Link
                  key={item.id}
                  to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                  onClick={() => setQuery("")}
                  className="block rounded-xl p-3 text-sm transition hover:bg-blue-50"
                >
                  <span className="font-bold text-slate-900">{item.title || item.type}</span>
                  <span className="text-slate-500"> — {item.place}</span>
                </Link>
              ))}
            </div>
          )}
        </header>

        {usingDemoData && (
          <p className="glass-subtle mb-5 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
            Showing sample boarding details for frontend testing.
          </p>
        )}

        {/* MAIN CONTENT */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_280px]">
          {/* LEFT COLUMN - BOARDING DETAILS */}
          <section className="glass-panel min-w-0 rounded-3xl p-5 md:p-7">
            {mainImage ? (
              <img
                src={mainImage}
                alt={listing.title || listing.type}
                className="h-[340px] w-full rounded-2xl object-cover shadow-md"
              />
            ) : (
              <div className="flex h-[340px] items-center justify-center rounded-2xl bg-blue-50 text-slate-400">
                Image unavailable
              </div>
            )}

            {/* IMAGE GALLERY */}
            <div className="mt-3 flex flex-wrap gap-3">
              {gallery.map((image) => (
                <button
                  key={image}
                  type="button"
                  onClick={() =>
                    setSelectedImage({
                      id: listing.id,
                      src: image,
                    })
                  }
                  className={`overflow-hidden rounded-xl border-2 transition ${
                    mainImage === image
                      ? "border-blue-600 shadow-md"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={image}
                    alt="Boarding room"
                    className="h-16 w-24 object-cover"
                  />
                </button>
              ))}
            </div>

            <h1 className="mt-6 text-2xl font-extrabold text-slate-900 md:text-3xl">
              {listing.title || listing.type}
            </h1>

            <p className="mt-2.5 text-2xl font-extrabold text-blue-600">
              {listing.price}
            </p>

            <p className="mt-4 flex items-center gap-2 text-slate-700">
              <FiMapPin className="shrink-0 text-blue-600" />
              {listing.place || "Location unavailable"}
            </p>

            {listing.distanceKm != null && (
              <p className="mt-1.5 text-sm font-medium text-blue-700">
                {listing.distanceKm} km from university
              </p>
            )}

            {/* FACILITIES */}
            <h2 className="mb-3 mt-7 text-sm font-extrabold uppercase tracking-wider text-blue-600">
              Facilities
            </h2>

            {facilities.length === 0 ? (
              <p className="text-sm text-slate-500">
                Facility information unavailable.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {facilities.map((facility, index) => (
                  <div
                    key={index}
                    className="glass-subtle flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold text-blue-900"
                  >
                    {facility === "Wi-Fi" ? (
                      <FiWifi className="text-blue-600" />
                    ) : (
                      <FiCheckCircle className="text-blue-600" />
                    )}
                    {facility}
                  </div>
                ))}
              </div>
            )}

            {/* DESCRIPTION */}
            <h2 className="mb-2.5 mt-7 text-sm font-extrabold uppercase tracking-wider text-blue-600">
              Description
            </h2>

            <p className="text-sm leading-relaxed text-slate-600">
              {listing.description ||
                `${listing.title || listing.type || "This boarding"} is located in ${listing.place || "an unspecified location"}. The listed rental price is ${listing.price || "unavailable"}.`}
            </p>

            <Link
              to={homePath}
              className="glass-subtle mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
            >
              <FiArrowLeft />
              Back to Home
            </Link>
          </section>

          {/* MIDDLE COLUMN - GOOGLE MAP */}
          <section className="glass-panel overflow-hidden rounded-3xl">
            {listing.place ? (
              <iframe
                key={listing.id}
                title={`Map of ${listing.place}`}
                src={`https://maps.google.com/maps?q=${mapLocation}&z=14&output=embed`}
                className="h-[500px] w-full border-0 lg:h-[750px]"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="flex h-[500px] items-center justify-center bg-blue-50 text-slate-500">
                Map location unavailable
              </div>
            )}

            <p className="border-t border-blue-100 bg-white/90 p-3 text-center text-xs font-semibold text-blue-800">
              Approximate boarding area
            </p>
          </section>

          {/* RIGHT COLUMN */}
          <aside className="space-y-6">
            {/* CONTACT OWNER */}
            <div className="glass-panel overflow-hidden rounded-3xl">
              <h2 className="glass-blue border-0 px-4 py-3.5 text-center text-base font-bold text-white">
                Contact Owner
              </h2>

              <div className="p-6 text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 shadow-lg shadow-blue-500/20 ring-4 ring-blue-100">
                  <FiUser size={38} className="text-white" />
                </div>

                <h3 className="mt-4 text-xl font-bold text-slate-900">
                  {owner ? owner.displayName || owner.name : "Owner"}
                </h3>

                {owner ? (
                  ownerVerified ? (
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-700">
                      <FiCheckCircle size={14} />
                      Verified Owner
                    </span>
                  ) : (
                    <span className="mt-3 inline-block rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5 text-xs font-bold text-rose-700">
                      Not Verified
                    </span>
                  )
                ) : (
                  <span className="mt-3 inline-block rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-bold text-blue-700">
                    Verification unavailable
                  </span>
                )}

                <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-slate-700">
                  <FiPhone className="text-blue-600" />
                  {owner ? owner.phone : "Contact unavailable"}
                </p>

                {owner && (
                  <p className="mt-4 text-xs leading-5 text-slate-400">
                    Sample owner and contact information. Verification status is for frontend demonstration only.
                  </p>
                )}
              </div>
            </div>

            {/* SIMILAR LISTINGS */}
            <div className="glass-panel rounded-3xl p-5">
              <h2 className="mb-5 text-center text-base font-extrabold uppercase tracking-wider text-blue-600">
                Similar Listings
              </h2>

              <div className="space-y-3.5">
                {similarListings.map((item) => (
                  <Link
                    key={item.id}
                    to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                    className="glass-subtle flex items-center gap-3 rounded-2xl p-2.5 transition hover:border-blue-300 hover:bg-white"
                  >
                    <img
                      src={item.img || item.image}
                      alt={item.title || item.type}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {item.type}
                      </h3>

                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {item.place}
                      </p>

                      <p className="mt-1 text-xs font-bold text-blue-600">
                        {item.price}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  );
}
