import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { MdCardGiftcard, MdClose, MdCheck } from "react-icons/md";

/* ------------------------------------------------------------------
   "Your first listing is free" popup for new owners. Display only.

   Props
   - open: show or hide the popup
   - onClose: called for "View Paid Plans", the X, Esc, or a backdrop click
   - onUseFree: called by "Create My Free Listing". If you leave it out,
     the owner is sent to createPath.
   - createPath: your create-listing route (default "/create-listing")

   Show it only to owners who still have their free listing, and
   enforce that rule on the server too.
------------------------------------------------------------------- */
export default function FreeListingPopup({ open, onClose, onUseFree, createPath = "/create-listing" }) {
  const navigate = useNavigate();
  const primaryRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    primaryRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleUseFree = () => {
    if (onUseFree) onUseFree();
    else navigate(createPath);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="free-listing-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-light-surface-container-lowest rounded-[16px] shadow-lg border border-light-outline-variant/60 p-8 flex flex-col items-center text-center gap-4 font-body"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors duration-150"
        >
          <MdClose className="text-title-lg" aria-hidden="true" />
        </button>

        <div className="w-16 h-16 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
          <MdCardGiftcard className="text-headline-lg" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1">
          <span className="font-label text-label-md uppercase tracking-wider text-light-primary">Welcome offer</span>
          <h2 id="free-listing-title" className="font-headline text-headline-md text-light-on-surface">
            Your first listing is free!
          </h2>
        </div>

        <p className="text-body-md text-light-on-surface-variant text-pretty">
          As a new owner on Boarding.lk, you can publish your first boarding advertisement at no cost.
        </p>

        <ul className="w-full bg-light-surface-container-low rounded-[10px] p-4 flex flex-col gap-2 text-body-sm text-light-on-surface-variant text-left">
          <li className="flex items-center gap-2">
            <MdCheck className="text-success text-title-md shrink-0" aria-hidden="true" />
            1 listing included
          </li>
          <li className="flex items-center gap-2">
            <MdCheck className="text-success text-title-md shrink-0" aria-hidden="true" />
            You can choose a paid plan at any time
          </li>
        </ul>

        <div className="w-full flex flex-col gap-2 pt-2">
          <button
            ref={primaryRef}
            type="button"
            onClick={handleUseFree}
            className="w-full py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
          >
            Create My Free Listing
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-150"
          >
            View Paid Plans
          </button>
        </div>
      </div>
    </div>
  );
}