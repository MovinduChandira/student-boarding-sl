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
  Active: "border-emerald-400/50 bg-emerald-600/90 text-white backdrop-blur-md",
  Approved: "border-emerald-400/50 bg-emerald-600/90 text-white backdrop-blur-md",
  Pending: "border-sky-300/50 bg-blue-600/90 text-white backdrop-blur-md",
  Occupied: "border-indigo-300/50 bg-indigo-600/90 text-white backdrop-blur-md",
  Featured: "border-cyan-300/50 bg-cyan-600/90 text-white backdrop-blur-md",
  Inactive: "border-slate-300/50 bg-slate-700/90 text-white backdrop-blur-md",
  Rejected: "border-rose-400/50 bg-rose-600/90 text-white backdrop-blur-md",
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
      className={`glass-card group relative flex flex-col overflow-hidden rounded-3xl text-slate-900 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 ${
        mine ? "w-[260px] shrink-0" : "w-full"
      }`}
    >
      {mine && (
        <span
          className={`absolute left-3 top-3 z-10 rounded-full border px-3 py-1 text-xs font-bold shadow-md ${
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
            className="h-[190px] w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-[190px] w-full items-center justify-center bg-blue-50 text-sm text-slate-400">
            No image
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {mine ? (
          <>
            <h3 className="text-lg font-bold text-slate-900">
              {item.type}
            </h3>

            <p className="mt-1 text-base font-extrabold text-blue-600">
              {item.price}
            </p>

            <p className="mt-1.5 mb-4 flex items-start gap-1.5 text-sm text-slate-500">
              <FiMapPin
                className="mt-0.5 shrink-0 text-blue-600"
                size={15}
              />

              <span>{item.place}</span>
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
              className="mt-auto w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
            >
              Edit
            </button>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-bold text-slate-900">
                  {item.type}
                </h3>

                <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                  <FiMapPin
                    className="mt-0.5 shrink-0 text-blue-600"
                    size={15}
                  />

                  <span className="line-clamp-2">{item.place}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleFavourite}
                aria-pressed={liked}
                aria-label="Save listing"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50/80 transition hover:scale-110 hover:bg-blue-100"
              >
                <FiHeart
                  size={18}
                  className={
                    liked
                      ? "fill-rose-500 text-rose-500"
                      : "text-slate-600"
                  }
                />
              </button>
            </div>

            <p className="mb-4 mt-4 text-lg font-extrabold text-blue-600">
              {item.price}
            </p>

            <button
              type="button"
              onClick={handleViewDetails}
              className="mt-auto w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
            >
              View Details
            </button>
          </>
        )}
      </div>
    </article>
  );
}
