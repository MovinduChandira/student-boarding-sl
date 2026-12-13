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

const badgeStyles = {
  Active: "bg-[#15803D] text-white",
  Approved: "bg-[#15803D] text-white",
  Pending: "bg-[#B45309] text-white",
  Occupied: "bg-[#0F2A4A] text-white",
  Featured: "bg-[#FDBF35] text-[#412D00]",
  Inactive: "bg-[#43474E] text-white",
  Rejected: "bg-[#BA1A1A] text-white",
};

// "Rs. 12,000/ month" -> "LKR 12,000/mo" (display only; the data is not changed)
const showPrice = (price) =>
  String(price ?? "")
    .replace(/^\s*Rs\.?\s*/i, "LKR ")
    .replace(/\/\s*month/i, "/mo");

export default function ListingCard({
  item,
  variant = "browse",
  role,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const favouriteIds = useFavourites();

  const [ownerLiked, setOwnerLiked] = useState(false);

  const mine = variant === "mine";

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const isOwner =
    role === "owner" ||
    location.pathname === "/owner-home" ||
    location.pathname === "/test-owner" ||
    location.pathname === "/my-listings" ||
    location.pathname === "/test-my-listings";

  const liked = isOwner
    ? ownerLiked
    : favouriteIds.some(
        (id) => String(id) === String(item.id)
      );

  function handleFavourite() {
    if (isOwner) {
      setOwnerLiked((previous) => !previous);
      return;
    }

    if (item.id == null) return;

    toggleFavourite(item.id);
  }

  function handleViewDetails() {
    if (item.id == null) return;

    const detailsPath = isOwner
      ? isTesting
        ? "/test-owner-boarding-details"
        : "/owner-boarding-details"
      : isTesting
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

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-lg border border-[#C4C6CF]/60 bg-white text-[#191C1E] shadow-sm transition-all duration-300 hover:shadow-md ${
        mine ? "min-w-[220px] max-w-[300px] flex-1" : "w-full"
      }`}
    >
      {mine ? (
        <span
          className={`absolute left-2.5 top-2.5 z-10 rounded px-2 py-0.5 text-[11px] font-bold ${
            badgeStyles[item.status] ||
            badgeStyles.Inactive
          }`}
        >
          {item.status}
        </span>
      ) : (
        <span className="absolute left-2.5 top-2.5 z-10 rounded bg-[#FDBF35] px-2 py-0.5 text-[11px] font-bold text-[#412D00]">
          Verified
        </span>
      )}

      <div className="relative overflow-hidden">
        {item.img || item.image ? (
          <img
            src={item.img || item.image}
            alt={item.title || item.type}
            className="h-[135px] w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-[135px] w-full items-center justify-center bg-[#ECEEF1] text-xs text-[#74777F]">
            No image
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-base font-bold text-[#191C1E]">
            {item.title || item.type}
          </h3>

          {mine && item.beds && (
            <span className="shrink-0 pt-0.5 font-mono text-[11px] text-[#43474E]">
              {item.beds}
            </span>
          )}

          {!mine && item.rating && (
            <span className="shrink-0 pt-0.5 text-xs font-semibold text-[#43474E]">
              <span className="text-[#FDBF35]">★</span> {item.rating}
            </span>
          )}

          {!mine && !isOwner && (
            <button
              type="button"
              onClick={handleFavourite}
              aria-pressed={liked}
              aria-label="Save listing"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C4C6CF]/60 bg-white transition hover:scale-110"
            >
              <FiHeart
                size={14}
                className={
                  liked
                    ? "fill-rose-500 text-rose-500"
                    : "text-[#43474E]"
                }
              />
            </button>
          )}
        </div>

        <p className="mt-2 font-mono text-sm font-bold text-[#191C1E]">
          {showPrice(item.price)}
        </p>

        <p className="mb-3 mt-1.5 flex items-start gap-1 text-xs text-[#43474E]">
          <FiMapPin
            className="mt-0.5 shrink-0 text-[#00152F]"
            size={12}
          />

          <span className="line-clamp-1">{item.place}</span>
        </p>

        {mine ? (
          <button
            type="button"
            onClick={() =>
              navigate(
                isTesting
                  ? `/test-edit-listing/${item.id}`
                  : `/edit-listing/${item.id}`,
                {
                  state: {
                    listing: item,
                  },
                }
              )
            }
            className="mt-auto w-full rounded-full bg-[#00152F] py-2 text-sm font-bold text-white transition hover:bg-[#0F2A4A]"
          >
            Edit
          </button>
        ) : (
          <button
            type="button"
            onClick={handleViewDetails}
            className="mt-auto w-full rounded-full border border-[#C4C6CF] bg-white py-2 text-sm font-semibold text-[#191C1E] transition hover:bg-[#F2F4F7]"
          >
            View Details
          </button>
        )}
      </div>
    </article>
  );
}