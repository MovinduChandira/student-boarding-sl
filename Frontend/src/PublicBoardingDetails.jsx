import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  MdArrowBack,
  MdVerified,
  MdLocationOn,
  MdDirectionsWalk,
  MdStar,
  MdWifi,
  MdBathtub,
  MdCountertops,
  MdVideocam,
  MdLocalLaundryService,
  MdBolt,
  MdRestaurant,
  MdLocalParking,
  MdMap,
  MdChat,
  MdFavoriteBorder,
  MdFlag,
  MdPerson,
  MdSearchOff,
} from "react-icons/md";
import PublicLayout from "./PublicLayout";
import { ROUTES } from "./publicRoutes";
import { publicListings } from "./publicSampleData";

const facilityMeta = {
  "Wi-Fi": { icon: MdWifi, label: "Fiber Wi-Fi" },
  "Attached Bath": { icon: MdBathtub, label: "Attached Bath" },
  Kitchen: { icon: MdCountertops, label: "Kitchen Access" },
  Security: { icon: MdVideocam, label: "24/7 CCTV" },
  Laundry: { icon: MdLocalLaundryService, label: "Washing Machine" },
  "Backup Power": { icon: MdBolt, label: "Backup Power" },
  Meals: { icon: MdRestaurant, label: "Meals Included" },
  Parking: { icon: MdLocalParking, label: "Parking" },
};

const h2Cls = "font-headline text-headline-md text-light-on-surface";

export default function PublicBoardingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chosenPhoto, setChosenPhoto] = useState(null);
  const [message, setMessage] = useState("");

  const item = publicListings.find((l) => String(l.id) === String(id));

  if (!item) {
    return (
      <PublicLayout active="search">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 p-12 text-center flex flex-col items-center gap-2">
            <MdSearchOff className="text-display-lg text-light-outline" aria-hidden="true" />
            <h1 className="font-headline text-title-lg text-light-on-surface">This listing could not be found</h1>
            <Link to={ROUTES.allListings} className="mt-2 px-5 py-2.5 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg">
              Browse All Listings
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const mainPhoto = chosenPhoto || item.gallery[0];
  const thumbs = item.gallery.filter((p) => p !== mainPhoto).slice(0, 2);

  // Visitors are not signed in here, so messaging goes through the login page.
  const handleInquiry = (e) => {
    e.preventDefault();
    navigate(ROUTES.login);
  };

  return (
    <PublicLayout active="search">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-body-sm text-light-on-surface-variant mb-4">
          <Link to={ROUTES.search} className="inline-flex items-center gap-1 text-light-primary hover:underline font-label">
            <MdArrowBack className="text-title-md" aria-hidden="true" />
            <span>Back to Search</span>
          </Link>
          <span>/</span>
          <span>{item.location.split(",")[0]}</span>
          <span>/</span>
          <span className="text-light-on-surface">{item.name}</span>
        </nav>

        {/* Gallery */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-8">
          <div className="md:col-span-8 rounded-[16px] overflow-hidden bg-light-surface-container">
            <img src={mainPhoto} alt={`${item.name} main photo`} className="w-full aspect-[16/10] object-cover" />
          </div>
          <div className="md:col-span-4 grid grid-cols-2 md:grid-cols-1 gap-4">
            {thumbs.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setChosenPhoto(src)}
                aria-label={`Show photo ${i + 2}`}
                className="rounded-[12px] overflow-hidden border border-light-outline-variant/60 hover:border-light-primary transition-colors duration-150"
              >
                <img src={src} alt={`${item.name} photo ${i + 2}`} className="w-full aspect-[16/10] object-cover" />
              </button>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-8">
            {/* Title & key meta */}
            <div className="flex flex-col gap-2 pb-6 border-b border-light-outline-variant/40">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                  <MdVerified className="text-body-md" aria-hidden="true" />
                  Verified Property
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#14532D] font-label text-label-md">
                  {item.bedsLeft} {item.bedsLeft > 1 ? "Rooms" : "Room"} Available
                </span>
                <span className="px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">{item.gender}</span>
              </div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">{item.name}</h1>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-body-md text-light-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <MdLocationOn className="text-title-md text-light-primary" aria-hidden="true" />
                  {item.address}
                </span>
                <span className="inline-flex items-center gap-1 font-numeric text-light-primary tabular-nums">
                  <MdDirectionsWalk className="text-title-md" aria-hidden="true" />
                  {item.distanceMeters}m from USJ ({item.walkMinutes} min walk)
                </span>
                <span className="inline-flex items-center gap-1">
                  <MdStar className="text-title-md text-gold-accent" aria-hidden="true" />
                  <span className="font-label text-light-on-surface tabular-nums">{item.rating}</span>
                  <span>({item.reviewCount} Student Reviews)</span>
                </span>
              </div>
            </div>

            {/* Description */}
            <section className="flex flex-col gap-2">
              <h2 className={h2Cls}>About This Boarding Place</h2>
              <p className="text-body-lg text-light-on-surface-variant text-pretty">{item.description}</p>
            </section>

            {/* Facilities */}
            <section className="flex flex-col gap-4">
              <h2 className={h2Cls}>Available Facilities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {item.facilities.map((f) => {
                  const meta = facilityMeta[f] || { icon: MdVerified, label: f };
                  const Icon = meta.icon;
                  return (
                    <div key={f} className="bg-light-surface-container-lowest rounded-[10px] border border-light-outline-variant/60 p-4 flex items-center gap-2">
                      <Icon className="text-title-lg text-light-primary" aria-hidden="true" />
                      <span className="font-label text-label-lg">{meta.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Map placeholder */}
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className={h2Cls}>Campus Distance &amp; Map</h2>
                <span className="font-numeric text-label-lg text-light-primary tabular-nums">
                  {item.distanceMeters}m • {item.walkMinutes} min walk
                </span>
              </div>
              <div className="rounded-[12px] border border-light-outline-variant/60 bg-light-surface-container-low p-8 flex flex-col items-center justify-center text-center gap-2 min-h-[220px]">
                <MdMap className="text-display-lg text-light-primary" aria-hidden="true" />
                <p className="font-headline text-title-md text-light-on-surface">{item.location} → University of Sri Jayewardenepura</p>
                <p className="text-body-sm text-light-on-surface-variant max-w-md">
                  A map preview will appear here. Distance is measured from the USJ main gate.
                </p>
              </div>
            </section>

            {/* Reviews */}
            <section className="flex flex-col gap-4">
              <h2 className={h2Cls}>Student Reviews</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {item.reviews.map((r) => (
                  <article key={r.name} className="bg-light-surface-container-lowest rounded-[12px] border border-light-outline-variant/60 p-6 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-lg text-light-on-surface">{r.name}</span>
                      <span className="inline-flex items-center gap-0.5 text-gold-accent">
                        <MdStar className="text-title-md" aria-hidden="true" />
                        <span className="font-label text-label-md text-light-on-surface">{r.rating}</span>
                      </span>
                    </div>
                    <p className="text-body-md text-light-on-surface-variant text-pretty">{r.text}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Pricing & contact card */}
          <aside className="lg:col-span-4 bg-light-surface-container-lowest rounded-[16px] border border-light-outline-variant/60 shadow-sm p-6 flex flex-col gap-6 lg:sticky lg:top-24">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-light-outline-variant/40">
              <div>
                <p className="text-body-sm text-light-on-surface-variant">Monthly Rent</p>
                <p className="font-numeric text-headline-md text-light-primary font-bold tabular-nums">
                  Rs. {item.price.toLocaleString()}
                  <span className="text-body-md font-normal text-light-on-surface-variant">/ month</span>
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-light-surface-container-low font-label text-label-md text-light-on-surface">{item.keyMoney}</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <MdPerson className="text-title-lg" aria-hidden="true" />
              </div>
              <div>
                <p className="font-headline text-title-md text-light-on-surface">{item.owner.name}</p>
                <p className="text-body-sm text-light-on-surface-variant">Verified Owner • {item.owner.response}</p>
              </div>
            </div>

            <form onSubmit={handleInquiry} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Message to Owner</span>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi, I am a USJ student interested in visiting this weekend."
                  className="w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[10px] bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
              >
                <MdChat className="text-title-md" aria-hidden="true" />
                <span>Sign In to Send Inquiry</span>
              </button>
              <p className="text-body-sm text-light-on-surface-variant">Sign in with your student account to message the owner.</p>
            </form>

            <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/40">
              <Link to={ROUTES.login} className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline">
                <MdFavoriteBorder className="text-title-md" aria-hidden="true" />
                <span>Sign In to Save</span>
              </Link>
              <Link to={ROUTES.login} className="inline-flex items-center gap-1.5 font-label text-label-md text-light-error hover:underline">
                <MdFlag className="text-title-md" aria-hidden="true" />
                <span>Report Listing</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
