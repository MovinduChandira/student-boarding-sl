
import { useState } from "react";
import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  FiHeart,
  FiMapPin,
} from "react-icons/fi";

import {
  useFavourites,
  toggleFavourite,
} from "./favouritesStorage.js";

// ====================================
// EXISTING LISTING STATUS STYLES
// ====================================

const badgeStyles = {
  Active: "border-[#4CAF50] bg-[#C8F0C8] text-[#1B7A1B]",
  Approved: "border-[#4CAF50] bg-[#C8F0C8] text-[#1B7A1B]",
  Pending: "border-[#E08A00] bg-[#FFF3CD] text-[#856404]",
  Occupied: "border-[#E08A00] bg-[#F5A524] text-white",
  Featured: "border-[#C98A4B] bg-[#F7D9B8] text-[#7A4A12]",
  Inactive: "border-black bg-[#D9D9D9] text-black",
  Rejected: "border-[#dc3545] bg-[#F8D7DA] text-[#721c24]",
};

/* variant "browse": heart + View Details (student and owner "All Listings")
   variant "mine":   status badge + Edit (owner "My Listings") */
export default function ListingCard({ item, variant = "browse" }) {
  const [liked, setLiked] = useState(false);
  const mine = variant === "mine";
  const picture = item.img || item.image;
=======
  Rejected: "border-[#dc3545] bg-[#F8D7DA] text-[#721c24]",
};

// ====================================
// LISTING CARD COMPONENT
// ====================================

export default function ListingCard({
  item,
  variant = "browse",
  role,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const favouriteIds = useFavourites();

  const [ownerLiked, setOwnerLiked] =
    useState(false);

  const mine = variant === "mine";

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const isOwner =
    role === "owner" ||
    location.pathname === "/owner-home" ||
    location.pathname === "/test-owner" ||
    location.pathname === "/my-listings";

  const liked = isOwner
    ? ownerLiked
    : favouriteIds.some(
        (id) => String(id) === String(item.id)
      );

  // ====================================
  // ADD OR REMOVE FAVOURITE
  // ====================================

  function handleFavourite() {
    if (isOwner) {
      setOwnerLiked((previous) => !previous);
      return;
    }

    if (item.id == null) return;

    toggleFavourite(item.id);
  }

  // ====================================
  // OPEN BOARDING DETAILS
  // ====================================

  function handleViewDetails() {
    if (item.id == null) return;

    const detailsPath = isTesting
      ? "/test-boarding-details"
      : "/boarding-details";

    navigate(
      `${detailsPath}/${encodeURIComponent(item.id)}`,
      {
        state: {
          listing: item,
          from: location.pathname,
        },
      }
    );
  }
>>>>>>> frontendWandana

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-3xl bg-[#D9D9D9] text-black ${
        mine ? "w-[250px] shrink-0" : "w-full"
      }`}
    >
      {picture ? (
        <img src={picture} alt={item.type} className="h-[190px] w-full object-cover" />
      ) : (
        <div className="flex h-[190px] w-full items-center justify-center bg-gray-300 text-gray-500">No image</div>
      )}
=======

      {/* OWNER LISTING STATUS */}

      {mine && (
        <span
          className={`absolute left-2 top-2 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            badgeStyles[item.status] ||
            badgeStyles.Inactive
          }`}
        >
          {item.status}
        </span>
      )}

      {/* BOARDING IMAGE */}

      <img
        src={item.img}
        alt={item.title || item.type}
        className="h-[190px] w-full object-cover"
      />
>>>>>>> frontendWandana

      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        {mine ? (
          <>

            {/* OWNER MY LISTINGS */}

            <h3 className="text-xl font-bold">
              {item.type}
            </h3>

            <p className="mt-1 text-lg font-semibold">
              {item.price}
            </p>


            <p className="mt-1 flex items-start gap-1.5 text-sm text-gray-500">
              <FiMapPin className="mt-0.5 shrink-0" size={16} />
              <span>{item.place}</span>
            </p>

            <button
              type="button"
              className="mt-auto w-full bg-[#2F7FD0] py-2.5 pt-2.5 text-lg font-semibold text-white hover:bg-[#2569b0]"
            >
              Edit
            </button>
          </>
        ) : (
          <>

            {/* BROWSE LISTINGS */}


            <div className="flex items-start justify-between gap-2">
              <div>

                <h3 className="text-xl font-bold">
                  {item.type}
                </h3>


                <p className="mt-1 flex items-start gap-1.5 text-sm text-gray-500">
                  <FiMapPin className="mt-0.5 shrink-0" size={16} />
                  <span>{item.place}</span>
                </p>
              </div>

              {/* FAVOURITE BUTTON */}


              <button
                onClick={() => setLiked(!liked)}
                aria-pressed={liked}
                aria-label="Save listing"
                className="mt-1 shrink-0"
              >

                <FiHeart
                  size={26}
                  className={
                    liked
                      ? "fill-[#e11d48] text-[#e11d48]"
                      : "text-black"
                  }
                />


              </button>
            </div>

            {/* BOARDING PRICE */}

            <p className="mb-4 mt-4 text-xl font-semibold">
              {item.price}
            </p>

            {/* VIEW DETAILS BUTTON */}

            <button
              type="button"
              onClick={
                isOwner
                  ? undefined
                  : handleViewDetails
              }
              className="mx-auto mt-auto w-[85%] rounded-full bg-[#3A86D8] py-2.5 text-lg font-semibold text-white hover:bg-[#2f74c0]"
            >
              View Details
            </button>

          </>
        )}
      </div>
    </article>
  );
}
