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
  Active: "border-emerald-300 bg-emerald-500/90 text-white backdrop-blur-md",
  Approved: "border-emerald-300 bg-emerald-500/90 text-white backdrop-blur-md",
  Pending: "border-[#BFD9FA] bg-[#5B86C9]/95 text-white backdrop-blur-md",
  Occupied: "border-indigo-300 bg-indigo-500/90 text-white backdrop-blur-md",
  Featured: "border-cyan-300 bg-cyan-600/90 text-white backdrop-blur-md",
  Inactive: "border-slate-300 bg-slate-600/90 text-white backdrop-blur-md",
  Rejected: "border-rose-300 bg-rose-500/90 text-white backdrop-blur-md",
};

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
      className={`glass-card group relative flex flex-col overflow-hidden rounded-2xl text-[#1E3A5F] transition-all duration-300 hover:-translate-y-0.5 ${
        mine ? "w-[215px] shrink-0" : "w-full"
      }`}
    >
      {mine && (
        <span
          className={`absolute left-2.5 top-2.5 z-10 rounded-full border px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
            badgeStyles[item.status] ||
            badgeStyles.Inactive
          }`}
        >
          {item.status}
        </span>
      )}

      <div className="relative overflow-hidden">
        {item.img || item.image ? (
          <img
            src={item.img || item.image}
            alt={item.title || item.type}
            className="h-[145px] w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-[145px] w-full items-center justify-center bg-[#E8F1FD] text-xs text-slate-400">
            No image
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        {mine ? (
          <>
            <h3 className="truncate text-sm font-bold text-[#1E3A5F]">
              {item.type}
            </h3>

            <p className="mt-0.5 text-xs font-extrabold text-[#4B75BA]">
              {item.price}
            </p>

            <p className="mb-3 mt-1 flex items-start gap-1 text-[11px] text-[#557094]">
              <FiMapPin
                className="mt-0.5 shrink-0 text-[#5B86C9]"
                size={12}
              />

              <span className="line-clamp-1">{item.place}</span>
            </p>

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
              className="mt-auto w-full rounded-xl bg-[#5B86C9] py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
            >
              Edit
            </button>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-[#1E3A5F]">
                  {item.type}
                </h3>

                <p className="mt-1 flex items-start gap-1 text-[11px] text-[#557094]">
                  <FiMapPin
                    className="mt-0.5 shrink-0 text-[#5B86C9]"
                    size={12}
                  />

                  <span className="line-clamp-1">{item.place}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleFavourite}
                aria-pressed={liked}
                aria-label="Save listing"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCEAFE] bg-[#F1F7FE] transition hover:scale-110"
              >
                <FiHeart
                  size={14}
                  className={
                    liked
                      ? "fill-rose-500 text-rose-500"
                      : "text-[#4A6587]"
                  }
                />
              </button>
            </div>

            <p className="mb-3 mt-2.5 text-sm font-extrabold text-[#4B75BA]">
              {item.price}
            </p>

            <button
              type="button"
              onClick={handleViewDetails}
              className="mt-auto w-full rounded-xl bg-[#5B86C9] py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
            >
              View Details
            </button>
          </>
        )}
      </div>
    </article>
  );
}
