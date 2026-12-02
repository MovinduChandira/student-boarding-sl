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
  FiMail,
  FiUser,
  FiCheckCircle,
  FiArrowLeft,
  FiNavigation,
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
      <div className="app-bg min-h-screen p-8 text-[#1E3A5F]">
        <div className="glass-panel mx-auto max-w-md rounded-2xl p-6 text-center">
          <h1 className="text-lg font-bold text-[#1E3A5F]">
            Loading boarding details...
          </h1>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="app-bg min-h-screen p-8 text-[#1E3A5F]">
        <div className="glass-panel mx-auto max-w-md rounded-2xl p-6">
          <h1 className="text-xl font-bold text-[#1E3A5F]">
            {error || "Boarding not found"}
          </h1>

          <Link
            to={homePath}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white"
          >
            <FiArrowLeft />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const demoOwner =
    isTesting && usingDemoData
      ? owners.find(
          (item) =>
            String(item.id) === String(listing.ownerId)
        )
      : null;

  const owner = usingDemoData
    ? demoOwner
    : listing.ownerName ||
      listing.ownerPhone ||
      listing.ownerEmail ||
      listing.ownerVerificationStatus
    ? {
        name: listing.ownerName || "Boarding Owner",
        phone: listing.ownerPhone || "",
        email: listing.ownerEmail || "",
        verificationStatus:
          listing.ownerVerificationStatus ||
          (listing.ownerVerified === true ? "verified" : "pending"),
      }
    : null;

  const ownerVerificationStatus = usingDemoData
    ? owner
      ? isOwnerVerified(owner.id)
        ? "verified"
        : "rejected"
      : null
    : owner?.verificationStatus || null;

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
    <div className="app-bg min-h-screen text-[#1E3A5F]">
      <div className="mx-auto max-w-[1160px] px-4 py-5 md:px-6">
        {/* TOP HEADER */}
        <header className="pastel-blue-surface relative mb-5 flex flex-wrap items-center gap-4 rounded-2xl px-4 py-2.5 text-white">
          <Link to={homePath}>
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

          <Link
            to={homePath}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/25"
          >
            <FiArrowLeft size={14} />
            Back
          </Link>

          {query.trim() && (
            <div className="glass-panel absolute left-0 right-0 top-full z-20 mt-2 rounded-2xl bg-white/95 p-2.5 text-[#1E3A5F] shadow-xl">
              {searchResults.length === 0 && (
                <p className="p-2.5 text-xs text-[#4A6587]">No listings found.</p>
              )}

              {searchResults.map((item) => (
                <Link
                  key={item.id}
                  to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                  onClick={() => setQuery("")}
                  className="block rounded-xl p-2.5 text-xs transition hover:bg-[#EAF3FC]"
                >
                  <span className="font-bold text-[#1E3A5F]">{item.title || item.type}</span>
                  <span className="text-[#557094]"> — {item.place}</span>
                </Link>
              ))}
            </div>
          )}
        </header>

        {usingDemoData && (
          <p className="glass-subtle mb-4 inline-block rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#3D608C]">
            Showing sample boarding details for frontend testing.
          </p>
        )}

        {/* ENHANCED 2-COLUMN DETAILED VIEW */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_310px]">
          {/* MAIN COLUMN: GALLERY + OVERVIEW + MAP */}
          <div className="min-w-0 space-y-5">
            {/* GALLERY CARD */}
            <section className="glass-panel overflow-hidden rounded-2xl p-4">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={listing.title || listing.type}
                  className="h-[260px] w-full rounded-xl object-cover md:h-[330px]"
                />
              ) : (
                <div className="flex h-[260px] items-center justify-center rounded-xl bg-[#E8F1FD] text-sm text-[#557094]">
                  Image unavailable
                </div>
              )}

              {gallery.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2.5">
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
                      className={`overflow-hidden rounded-lg border-2 transition ${
                        mainImage === image
                          ? "border-[#5B86C9] shadow-xs"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={image}
                        alt="Boarding room"
                        className="h-14 w-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* OVERVIEW, FACILITIES & DESCRIPTION CARD */}
            <section className="glass-panel rounded-2xl p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCEAFE] pb-4">
                <div>
                  <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
                    {listing.title || listing.type}
                  </h1>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#4A6587]">
                    <span className="flex items-center gap-1.5">
                      <FiMapPin className="shrink-0 text-[#5B86C9]" />
                      {listing.place || "Location unavailable"}
                    </span>

                    {listing.distanceKm != null && (
                      <span className="glass-subtle inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold text-[#3D608C]">
                        <FiNavigation size={11} className="text-[#5B86C9]" />
                        {listing.distanceKm} km from university
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-[#EAF3FC] px-3.5 py-2 text-right">
                  <p className="text-lg font-extrabold text-[#4B75BA]">
                    {listing.price}
                  </p>
                </div>
              </div>

              {/* FACILITIES */}
              <div className="mt-5">
                <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">
                  Facilities
                </h2>

                {facilities.length === 0 ? (
                  <p className="text-xs text-[#557094]">
                    Facility information unavailable.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {facilities.map((facility, index) => (
                      <div
                        key={index}
                        className="glass-subtle flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#294973]"
                      >
                        {facility === "Wi-Fi" ? (
                          <FiWifi className="shrink-0 text-[#5B86C9]" />
                        ) : (
                          <FiCheckCircle className="shrink-0 text-[#5B86C9]" />
                        )}
                        <span className="truncate">{facility}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* DESCRIPTION */}
              <div className="mt-5 border-t border-[#DCEAFE] pt-5">
                <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">
                  Description
                </h2>

                <p className="text-xs leading-relaxed text-[#4A6587] md:text-sm">
                  {listing.description ||
                    `${listing.title || listing.type || "This boarding"} is located in ${listing.place || "an unspecified location"}. The listed rental price is ${listing.price || "unavailable"}.`}
                </p>
              </div>
            </section>

            {/* LOCATION MAP CARD */}
            <section className="glass-panel overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-[#DCEAFE] px-5 py-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">
                  Location Map
                </h2>
                <span className="text-[11px] font-medium text-[#557094]">
                  Approximate boarding area
                </span>
              </div>

              {listing.place ? (
                <iframe
                  key={listing.id}
                  title={`Map of ${listing.place}`}
                  src={`https://maps.google.com/maps?q=${mapLocation}&z=14&output=embed`}
                  className="h-[260px] w-full border-0 md:h-[300px]"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex h-[240px] items-center justify-center bg-[#EAF3FC] text-xs text-[#557094]">
                  Map location unavailable
                </div>
              )}
            </section>
          </div>

          {/* RIGHT STICKY SIDEBAR: CONTACT OWNER + SIMILAR LISTINGS */}
          <aside className="space-y-5 lg:sticky lg:top-5">
            {/* CONTACT OWNER */}
            <div className="glass-panel overflow-hidden rounded-2xl">
              <h2 className="pastel-blue-surface border-0 px-4 py-2.5 text-center text-sm font-bold text-white">
                Contact Owner
              </h2>

              <div className="p-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#5B86C9] text-white shadow-xs ring-4 ring-[#E8F1FD]">
                  <FiUser size={26} />
                </div>

                <h3 className="mt-3 text-base font-bold text-[#1E3A5F]">
                  {owner ? owner.displayName || owner.name : "Owner"}
                </h3>

                {owner ? (
                  ownerVerificationStatus === "verified" ? (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
                      <FiCheckCircle size={12} />
                      Verified Owner
                    </span>
                  ) : ownerVerificationStatus === "rejected" ? (
                    <span className="mt-2 inline-block rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
                      Not Verified
                    </span>
                  ) : (
                    <span className="mt-2 inline-block rounded-full border border-[#C7DDFB] bg-[#EAF3FC] px-3 py-1 text-[11px] font-bold text-[#3D608C]">
                      Pending Verification
                    </span>
                  )
                ) : (
                  <span className="mt-2 inline-block rounded-full border border-[#C7DDFB] bg-[#EAF3FC] px-3 py-1 text-[11px] font-bold text-[#3D608C]">
                    Verification unavailable
                  </span>
                )}

                <div className="mt-4 space-y-2 text-left">
                  <div className="glass-subtle flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#1E3A5F]">
                    <FiPhone className="shrink-0 text-[#5B86C9]" />
                    <span className="truncate">
                      {owner?.phone || "Contact unavailable"}
                    </span>
                  </div>

                  {owner?.email && (
                    <div className="glass-subtle flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1E3A5F]">
                      <FiMail className="shrink-0 text-[#5B86C9]" />
                      <span className="truncate">{owner.email}</span>
                    </div>
                  )}
                </div>

                {usingDemoData && owner && (
                  <p className="mt-3 text-[11px] leading-4 text-[#557094]">
                    Sample owner and contact information. Verification status is for frontend demonstration only.
                  </p>
                )}
              </div>
            </div>

            {/* SIMILAR LISTINGS */}
            <div className="glass-panel rounded-2xl p-4">
              <h2 className="mb-3.5 text-xs font-extrabold uppercase tracking-wider text-[#5B86C9]">
                Similar Listings
              </h2>

              <div className="space-y-2.5">
                {similarListings.map((item) => (
                  <Link
                    key={item.id}
                    to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                    className="glass-subtle flex items-center gap-3 rounded-xl p-2 transition hover:bg-white"
                  >
                    <img
                      src={item.img || item.image}
                      alt={item.title || item.type}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                    />

                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-bold text-[#1E3A5F]">
                        {item.type}
                      </h3>

                      <p className="mt-0.5 truncate text-[11px] text-[#557094]">
                        {item.place}
                      </p>

                      <p className="mt-1 text-[11px] font-extrabold text-[#4B75BA]">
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
