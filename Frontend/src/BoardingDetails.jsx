import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  MdArrowBack,
  MdBathtub,
  MdBolt,
  MdChat,
  MdCountertops,
  MdDirectionsWalk,
  MdFavorite,
  MdFavoriteBorder,
  MdFlag,
  MdLocalLaundryService,
  MdLocalParking,
  MdLocationOn,
  MdMailOutline,
  MdMap,
  MdPerson,
  MdPhone,
  MdRestaurant,
  MdSearch,
  MdSearchOff,
  MdStar,
  MdVerified,
  MdVideocam,
  MdWifi,
} from "react-icons/md";
import logoLight from "./assets/logo-header.png";
import { PublicFooter } from "./PublicLayout.jsx";
import { allListings } from "./listingsData.js";
import { listingsApi, reviewsApi } from "./api.js";
import { StarDisplay } from "./StaysAndReviewsPanel.jsx";
import { owners } from "./ownersData.js";
import { isOwnerVerified } from "./ownerVerificationStorage.js";
import { useFavourites, toggleFavourite } from "./favouritesStorage.js";
import { genderOf } from "./AllListingsContent.jsx";

const facilityMeta = {
  "Wi-Fi": { icon: MdWifi, label: "Fiber Wi-Fi" },
  WiFi: { icon: MdWifi, label: "Wi-Fi" },
  "Attached Bath": { icon: MdBathtub, label: "Attached Bath" },
  "Attached washroom": { icon: MdBathtub, label: "Attached Washroom" },
  Kitchen: { icon: MdCountertops, label: "Kitchen Access" },
  "Cooking allowed": { icon: MdCountertops, label: "Cooking Allowed" },
  Security: { icon: MdVideocam, label: "24/7 CCTV" },
  Laundry: { icon: MdLocalLaundryService, label: "Washing Machine" },
  "Backup Power": { icon: MdBolt, label: "Backup Power" },
  Meals: { icon: MdRestaurant, label: "Meals Included" },
  "Meal provided": { icon: MdRestaurant, label: "Meals Provided" },
  Parking: { icon: MdLocalParking, label: "Parking" },
  AC: { icon: MdBolt, label: "Air Conditioning" },
};

const h2Cls = "font-headline text-headline-md text-light-on-surface";

export default function BoardingDetails() {
  const { id } = useParams();
  const location = useLocation();
  const favouriteIds = useFavourites();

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

  const inboxPath = isTesting ? "/test-inbox" : "/inbox";
  const reportsPath = isTesting ? "/test-student-reports" : "/student-reports";

  const [listings, setListings] = useState(
    isTesting ? allListings : []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [usingDemoData, setUsingDemoData] = useState(isTesting);
  const [selectedImage, setSelectedImage] = useState(null);
  const [query, setQuery] = useState("");
  const [, setVerificationVersion] = useState(0);
  const [ownerReviewsData, setOwnerReviewsData] = useState({
    averageRating: null,
    reviewCount: 0,
    reviews: [],
  });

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

  const listing =
    listings.find((item) => String(item.id) === String(id)) ||
    (location.state?.listing &&
    String(location.state.listing.id) === String(id)
      ? location.state.listing
      : null);

  const listingOwnerUserId = listing?.ownerUserId || null;

  useEffect(() => {
    if (usingDemoData || !listingOwnerUserId) return;
    let active = true;
    reviewsApi
      .getUserReviews(listingOwnerUserId, "student_to_owner")
      .then((res) => {
        if (!active) return;
        setOwnerReviewsData({
          averageRating: res?.averageRating ?? null,
          reviewCount: Number(res?.reviewCount || 0),
          reviews: Array.isArray(res?.reviews) ? res.reviews : [],
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [usingDemoData, listingOwnerUserId]);

  const topHeader = (
    <header className="sticky top-0 z-30 border-b border-light-primary-container bg-light-primary text-light-on-primary">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to={homePath} className="flex shrink-0 items-center">
          <img
            src={logoLight}
            alt="Boarding.lk"
            className="h-10 w-auto object-contain"
          />
        </Link>

        <label className="hidden max-w-md flex-1 items-center gap-2 rounded-[10px] border border-light-on-primary/20 bg-white px-3.5 py-2 text-sm text-light-on-surface sm:flex">
          <MdSearch className="text-lg text-light-primary" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by university or location..."
            className="w-full bg-transparent text-sm text-light-on-surface outline-none placeholder:text-[#74777F]"
          />
        </label>

        <Link
          to={homePath}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-light-on-primary/30 px-4 py-2 font-label text-label-lg text-light-on-primary transition-colors duration-150 hover:bg-light-primary-container"
        >
          <MdArrowBack className="text-title-md" aria-hidden="true" />
          <span>Back</span>
        </Link>

        {query.trim() && (
          <div className="absolute left-4 right-4 top-full z-20 mt-2 rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-2.5 text-light-on-surface shadow-xl sm:left-auto sm:right-8 sm:w-full sm:max-w-md">
            {listings.filter((item) =>
              `${item.title || ""} ${item.type || ""} ${item.place || ""}`
                .toLowerCase()
                .includes(query.trim().toLowerCase())
            ).length === 0 ? (
              <p className="p-2.5 text-body-sm text-light-on-surface-variant">
                No listings found.
              </p>
            ) : (
              listings
                .filter((item) =>
                  `${item.title || ""} ${item.type || ""} ${item.place || ""}`
                    .toLowerCase()
                    .includes(query.trim().toLowerCase())
                )
                .slice(0, 6)
                .map((item) => (
                  <Link
                    key={item.id}
                    to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                    onClick={() => setQuery("")}
                    className="block rounded-[8px] p-2.5 text-body-md transition hover:bg-light-surface-container-low"
                  >
                    <span className="font-semibold text-light-on-surface">
                      {item.title || item.type}
                    </span>
                    <span className="text-light-on-surface-variant">
                      {" "}
                      — {item.place}
                    </span>
                  </Link>
                ))
            )}
          </div>
        )}
      </div>
    </header>
  );

  if (loading && !listing) {
    return (
      <div className="flex min-h-screen flex-col bg-light-surface font-body text-light-on-surface antialiased">
        {topHeader}
        <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-[16px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-8 text-center">
            <h1 className="font-headline text-title-lg text-light-on-surface">
              Loading boarding details...
            </h1>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="flex min-h-screen flex-col bg-light-surface font-body text-light-on-surface antialiased">
        {topHeader}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-2 rounded-[16px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-12 text-center">
            <MdSearchOff className="text-display-lg text-light-outline-variant" aria-hidden="true" />
            <h1 className="font-headline text-title-lg text-light-on-surface">
              {error || "This listing could not be found"}
            </h1>
            <Link
              to={homePath}
              className="mt-2 rounded-[10px] bg-light-primary px-5 py-2.5 font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              Back to Home
            </Link>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const demoOwner =
    isTesting && usingDemoData
      ? owners.find((item) => String(item.id) === String(listing.ownerId))
      : null;

  const owner = usingDemoData
    ? demoOwner
    : listing.ownerName ||
      listing.ownerPhone ||
      listing.ownerEmail ||
      listing.ownerVerificationStatus
    ? {
        userId: listing.ownerUserId || null,
        name: listing.ownerName || "Boarding Owner",
        phone: listing.ownerPhone || "",
        email: listing.ownerEmail || "",
        avgRating: listing.ownerAvgRating ?? null,
        reviewCount: Number(listing.ownerReviewCount || 0),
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
        ...(Array.isArray(listing.images) ? listing.images : []),
      ].filter((image) => typeof image === "string" && image.trim())
    ),
  ];

  const mainPhoto =
    selectedImage?.id === listing.id && gallery.includes(selectedImage.src)
      ? selectedImage.src
      : gallery[0];

  const thumbs = gallery.filter((src) => src !== mainPhoto).slice(0, 3);
  const facilities = Array.isArray(listing.facilities) ? listing.facilities : [];
  const genderLabel = genderOf(listing);

  const similarListings = listings
    .filter((item) => String(item.id) !== String(listing.id))
    .sort(
      (a, b) =>
        Number(b.type === listing.type) - Number(a.type === listing.type)
    )
    .slice(0, 3);

  const mapLocation = encodeURIComponent(`${listing.place || ""}, Sri Lanka`);
  const saved = favouriteIds.some(
    (favId) => String(favId) === String(listing.id)
  );

  function handleToggleSave() {
    if (listing.id == null) return;
    toggleFavourite(listing.id);
  }

  return (
    <div className="flex min-h-screen flex-col bg-light-surface font-body text-light-on-surface antialiased">
      {topHeader}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-2 text-body-sm text-light-on-surface-variant"
        >
          <Link
            to={homePath}
            className="inline-flex items-center gap-1 font-label text-light-primary hover:underline"
          >
            <MdArrowBack className="text-title-md" aria-hidden="true" />
            <span>Back to Listings</span>
          </Link>
          <span>/</span>
          <span>{listing.place?.split(",")[0] || "Location"}</span>
          <span>/</span>
          <span className="text-light-on-surface">
            {listing.title || listing.type}
          </span>
        </nav>

        {usingDemoData && (
          <p className="mb-4 inline-block rounded-full bg-light-surface-container-low px-3.5 py-1 text-body-sm font-semibold text-light-on-surface-variant">
            Showing sample boarding details for frontend testing.
          </p>
        )}

        {/* Gallery */}
        <section className="mb-8 max-w-2xl grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div
            className={`overflow-hidden rounded-[14px] bg-light-surface-container ${
              thumbs.length > 0 ? "sm:col-span-9" : "sm:col-span-12"
            }`}
          >
            {mainPhoto ? (
              <img
                src={mainPhoto}
                alt={listing.title || listing.type}
                className="h-52 sm:h-60 w-full object-cover"
              />
            ) : (
              <div className="flex h-52 sm:h-60 items-center justify-center text-body-md text-light-on-surface-variant">
                Image unavailable
              </div>
            )}
          </div>

          {thumbs.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:col-span-3 sm:grid-cols-1">
              {thumbs.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() =>
                    setSelectedImage({
                      id: listing.id,
                      src,
                    })
                  }
                  aria-label={`Show photo ${i + 2}`}
                  className="overflow-hidden rounded-[10px] border border-light-outline-variant/60 transition-colors duration-150 hover:border-light-primary"
                >
                  <img
                    src={src}
                    alt={`${listing.title || listing.type} preview ${i + 2}`}
                    className="h-24 w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Main Content + Sticky Owner Card */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-8 lg:col-span-8">
            {/* Title & Meta */}
            <div className="flex flex-col gap-2 border-b border-light-outline-variant/40 pb-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-light-secondary-container px-2.5 py-1 font-label text-label-md text-light-on-secondary-container">
                  <MdVerified className="text-body-md" aria-hidden="true" />
                  Verified Property
                </span>
                {listing.type && (
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 font-label text-label-md text-[#14532D]">
                    {listing.type}
                  </span>
                )}
                {genderLabel && (
                  <span className="rounded-full bg-light-primary px-2.5 py-1 font-label text-label-md text-light-on-primary">
                    {genderLabel}
                  </span>
                )}
              </div>

              <h1 className="font-headline text-headline-lg-mobile text-light-on-surface md:text-headline-lg">
                {listing.title || listing.type}
              </h1>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-body-md text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <MdLocationOn className="text-title-md text-light-primary" aria-hidden="true" />
                  {listing.place || "Location unavailable"}
                </span>

                {listing.distanceKm != null && (
                  <span className="inline-flex items-center gap-1 font-numeric tabular-nums text-light-primary">
                    <MdDirectionsWalk className="text-title-md" aria-hidden="true" />
                    {listing.distanceKm} km from university
                  </span>
                )}

                {listing.rating && (
                  <span className="inline-flex items-center gap-1">
                    <MdStar className="text-title-md text-gold-accent" aria-hidden="true" />
                    <span className="font-label tabular-nums text-light-on-surface">
                      {listing.rating}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <section className="flex flex-col gap-2">
              <h2 className={h2Cls}>About This Boarding Place</h2>
              <p className="text-pretty text-body-lg text-light-on-surface-variant">
                {listing.description ||
                  `${listing.title || listing.type || "This boarding"} is located in ${listing.place || "an unspecified location"}. The listed rental price is ${listing.price || "unavailable"}.`}
              </p>
            </section>

            {/* Facilities */}
            <section className="flex flex-col gap-4">
              <h2 className={h2Cls}>Available Facilities</h2>
              {facilities.length === 0 ? (
                <p className="text-body-md text-light-on-surface-variant">
                  Facility information unavailable.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {facilities.map((facility, index) => {
                    const meta = facilityMeta[facility] || {
                      icon: MdVerified,
                      label: facility,
                    };
                    const Icon = meta.icon;
                    return (
                      <div
                        key={index}
                        className="flex items-center gap-2 rounded-[10px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-4"
                      >
                        <Icon
                          className="shrink-0 text-title-lg text-light-primary"
                          aria-hidden="true"
                        />
                        <span className="truncate font-label text-label-lg">
                          {meta.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Campus Distance & Map */}
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className={h2Cls}>Campus Distance &amp; Map</h2>
                {listing.distanceKm != null && (
                  <span className="font-numeric text-label-lg tabular-nums text-light-primary">
                    {listing.distanceKm} km from campus
                  </span>
                )}
              </div>

              {listing.place ? (
                <div className="overflow-hidden rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-lowest">
                  <iframe
                    key={listing.id}
                    title={`Map of ${listing.place}`}
                    src={`https://maps.google.com/maps?q=${mapLocation}&z=14&output=embed`}
                    className="h-[280px] w-full border-0"
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-low p-8 text-center">
                  <MdMap className="text-display-lg text-light-primary" aria-hidden="true" />
                  <p className="font-headline text-title-md text-light-on-surface">
                    Location Map Unavailable
                  </p>
                </div>
              )}
            </section>

            {/* Owner Reviews from Verified Stays (Persists Across Expired Listings) */}
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={h2Cls}>Owner Reviews from Verified Stays</h2>
                {(ownerReviewsData.averageRating ?? owner?.avgRating) != null && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#FEF3C7] px-3 py-1 font-label text-label-md text-[#78350F]">
                    <StarDisplay rating={ownerReviewsData.averageRating ?? owner?.avgRating} size={14} />
                    <span className="tabular-nums">
                      {ownerReviewsData.averageRating ?? owner?.avgRating} (
                      {ownerReviewsData.reviewCount || owner?.reviewCount || 0}{" "}
                      {(ownerReviewsData.reviewCount || owner?.reviewCount || 0) === 1
                        ? "stay"
                        : "stays"}
                      )
                    </span>
                  </div>
                )}
              </div>

              {ownerReviewsData.reviews.length === 0 ? (
                <p className="rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-5 text-body-md text-light-on-surface-variant">
                  No verified stay reviews for this owner yet. Completed student stay reviews remain visible across all listings.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {ownerReviewsData.reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="flex flex-col gap-2 rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-headline text-title-md text-light-on-surface">
                          {rev.reviewerName}
                        </span>
                        <StarDisplay rating={rev.rating} size={14} />
                      </div>
                      <p className="text-body-sm font-semibold text-light-primary">
                        {rev.listingTitle}
                        {rev.listingStatus && rev.listingStatus !== "approved"
                          ? " (Past Listing)"
                          : ""}
                      </p>
                      <p className="text-body-md text-light-on-surface-variant">
                        {rev.comment}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Similar Listings */}
            {similarListings.length > 0 && (
              <section className="flex flex-col gap-4">
                <h2 className={h2Cls}>Similar Boarding Places</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {similarListings.map((item) => (
                    <Link
                      key={item.id}
                      to={`${detailsPath}/${encodeURIComponent(item.id)}`}
                      className="flex flex-col overflow-hidden rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-lowest shadow-sm transition hover:border-light-primary"
                    >
                      <img
                        src={item.img || item.image}
                        alt={item.title || item.type}
                        className="h-32 w-full object-cover"
                      />
                      <div className="p-3.5">
                        <h3 className="truncate font-headline text-title-md text-light-on-surface">
                          {item.title || item.type}
                        </h3>
                        <p className="mt-0.5 truncate text-body-sm text-light-on-surface-variant">
                          {item.place}
                        </p>
                        <p className="mt-1.5 font-numeric text-body-md font-semibold text-light-primary">
                          {item.price}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sticky Pricing & Real Owner Card */}
          <aside className="flex flex-col gap-5 rounded-[16px] border border-light-outline-variant/60 bg-light-surface-container-lowest p-6 shadow-sm lg:sticky lg:top-24 lg:col-span-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-light-outline-variant/40 pb-4">
              <div>
                <p className="text-body-sm text-light-on-surface-variant">
                  Monthly Rent
                </p>
                <p className="font-numeric text-headline-md font-bold tabular-nums text-light-primary">
                  {listing.price}
                </p>
              </div>
              {listing.type && (
                <span className="rounded-full bg-light-surface-container-low px-2.5 py-1 font-label text-label-md text-light-on-surface">
                  {listing.type}
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-light-primary text-light-on-primary">
                <MdPerson className="text-title-lg" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-headline text-title-md text-light-on-surface">
                  {owner ? owner.displayName || owner.name : "Boarding Owner"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {owner ? (
                    ownerVerificationStatus === "verified" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-label text-label-md text-[#14532D]">
                        <MdVerified className="text-body-sm" aria-hidden="true" />
                        Verified Owner
                      </span>
                    ) : ownerVerificationStatus === "rejected" ? (
                      <span className="inline-block rounded-full bg-[#FFDAD6] px-2.5 py-0.5 font-label text-label-md text-[#BA1A1A]">
                        Not Verified
                      </span>
                    ) : (
                      <span className="inline-block rounded-full bg-light-surface-container-low px-2.5 py-0.5 font-label text-label-md text-light-primary">
                        Pending Verification
                      </span>
                    )
                  ) : (
                    <span className="inline-block rounded-full bg-light-surface-container-low px-2.5 py-0.5 font-label text-label-md text-light-on-surface-variant">
                      Verification unavailable
                    </span>
                  )}
                  {(ownerReviewsData.averageRating ?? owner?.avgRating) != null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-label text-label-md text-[#78350F]">
                      ★ {ownerReviewsData.averageRating ?? owner?.avgRating} (
                      {ownerReviewsData.reviewCount || owner?.reviewCount || 0})
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-light-outline-variant/40 pt-4">
              {owner?.phone ? (
                <a
                  href={`tel:${owner.phone}`}
                  className="flex items-center gap-2.5 rounded-[10px] border border-light-outline-variant/60 bg-light-surface-container-low px-3.5 py-2.5 text-body-md font-semibold text-light-on-surface transition hover:border-light-primary"
                >
                  <MdPhone className="shrink-0 text-title-md text-light-primary" aria-hidden="true" />
                  <span className="truncate font-numeric">{owner.phone}</span>
                </a>
              ) : (
                <div className="flex items-center gap-2.5 rounded-[10px] border border-light-outline-variant/60 bg-light-surface-container-low px-3.5 py-2.5 text-body-md font-semibold text-light-on-surface">
                  <MdPhone className="shrink-0 text-title-md text-light-primary" aria-hidden="true" />
                  <span className="truncate font-numeric">Contact unavailable</span>
                </div>
              )}

              {owner?.email && (
                <a
                  href={`mailto:${owner.email}`}
                  className="flex items-center gap-2.5 rounded-[10px] border border-light-outline-variant/60 bg-light-surface-container-low px-3.5 py-2.5 text-body-md font-medium text-light-on-surface transition hover:border-light-primary"
                >
                  <MdMailOutline className="shrink-0 text-title-md text-light-primary" aria-hidden="true" />
                  <span className="truncate">{owner.email}</span>
                </a>
              )}
            </div>

            {usingDemoData && owner && (
              <p className="text-body-sm text-light-on-surface-variant">
                Sample owner and contact information for frontend demonstration.
              </p>
            )}

            {!isOwner && (
              <>
                <Link
                  to={`${inboxPath}?listingId=${encodeURIComponent(listing.id)}`}
                  state={{
                    startListing: {
                      id: listing.id,
                      title: listing.title || listing.type,
                      place: listing.place || "",
                      price: listing.price || "",
                      ownerId: owner?.id || listing.ownerId || null,
                      owner: owner?.displayName || owner?.name || "Boarding Owner",
                      ownerPhone: owner?.phone || "",
                      ownerEmail: owner?.email || "",
                      ownerVerified: ownerVerificationStatus === "verified",
                    },
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-light-primary px-5 py-3 font-label text-label-lg text-light-on-primary transition-colors duration-150 hover:bg-light-primary-container"
                >
                  <MdChat className="text-title-md" aria-hidden="true" />
                  <span>Message Owner</span>
                </Link>

                <div className="flex items-center justify-between border-t border-light-outline-variant/40 pt-3">
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                  >
                    {saved ? (
                      <MdFavorite className="text-title-md text-light-error" aria-hidden="true" />
                    ) : (
                      <MdFavoriteBorder className="text-title-md" aria-hidden="true" />
                    )}
                    <span>{saved ? "Saved to Favourites" : "Save Listing"}</span>
                  </button>

                  <Link
                    to={reportsPath}
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-light-error hover:underline"
                  >
                    <MdFlag className="text-title-md" aria-hidden="true" />
                    <span>Report Listing</span>
                  </Link>
                </div>
              </>
            )}
          </aside>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
