import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { listingsApi } from "./api.js";
import { getOwnerListings, saveListing, deleteListing } from "./listingsStore.js";

const badgeStyles = {
  Active: "bg-[#15803D] text-white",
  Approved: "bg-[#15803D] text-white",
  Pending: "bg-[#B45309] text-white",
  Occupied: "bg-[#0F2A4A] text-[#D4E3FF]",
  Featured: "bg-[#FDBF35] text-[#412D00]",
  Inactive: "bg-[#E0E3E6] text-[#43474E]",
  Rejected: "bg-[#BA1A1A] text-white",
};

const plainPrice = (price = "") => price.replace(/Rs\.?\s*/i, "").replace(/\/.*$/, "").trim();

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function MyListings() {
  const navigate = useNavigate();
  const location = useLocation();
  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const [list, setList] = useState(() => (isTesting ? getOwnerListings() : []));
  const [loading, setLoading] = useState(!isTesting);
  const [usingDemoData, setUsingDemoData] = useState(isTesting);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const notice = location.state?.notice || "";

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listingsApi.getMyListings();
      if (!Array.isArray(data)) {
        throw new Error("Unexpected listing data.");
      }
      setList(data);
      setUsingDemoData(false);
    } catch (err) {
      if (isTesting) {
        setList(getOwnerListings());
        setUsingDemoData(true);
      } else {
        setList([]);
        setUsingDemoData(false);
        setError(err.message || "Unable to load your listings.");
      }
    } finally {
      setLoading(false);
    }
  }, [isTesting]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const q = query.trim().toLowerCase();
  const rows = list.filter((l) =>
    `${l.title ?? ""} ${l.type ?? ""} ${l.place ?? ""} ${l.status ?? ""}`.toLowerCase().includes(q)
  );

  async function handleAction(item, action) {
    setError("");
    if (action === "edit") {
      navigate(
        isTesting ? `/test-edit-listing/${item.id}` : `/edit-listing/${item.id}`,
        { state: { listing: item } }
      );
      return;
    }
    if (action === "delete") {
      if (!window.confirm(`Delete "${item.title || item.type}"? This cannot be undone.`)) return;
      if (isTesting && usingDemoData) {
        deleteListing(item.id);
        setList(getOwnerListings());
        return;
      }
      try {
        await listingsApi.delete(item.id);
        await loadListings();
      } catch (err) {
        setError(err.message || "Could not delete the listing.");
      }
      return;
    }
    if (isTesting && usingDemoData) {
      const ok = saveListing({ ...item, status: action });
      if (!ok) setError("Could not update the listing.");
      setList(getOwnerListings());
      return;
    }
    try {
      await listingsApi.updateMyStatus(item.id, action);
      await loadListings();
    } catch (err) {
      setError(err.message || "Could not update the listing.");
    }
  }

  return (
    <DashboardLayout role="owner">
      <div className="flex items-center gap-2.5">
        <h1 className="text-2xl font-bold text-[#191C1E]">My Listings</h1>
        <span className="rounded-full bg-[#ECEEF1] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#43474E]">
          {list.length}
        </span>
      </div>
      <p className="text-sm text-[#43474E]">
        Manage your active and pending boarding rooms
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isTesting ? "/test-create-listing" : "/create-listing"}
          className="inline-block rounded-full bg-[#00152F] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0F2A4A]"
        >
          + Add New Listing
        </Link>

        <label className="relative flex w-full max-w-[340px] items-center">
          <FiSearch className="pointer-events-none absolute left-4 text-base text-[#43474E]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search my listings"
            aria-label="Search my listings"
            className="w-full rounded-full border border-[#C4C6CF]/60 bg-[#F2F4F7] py-2.5 pl-11 pr-4 text-sm text-[#191C1E] outline-none transition-colors placeholder:text-[#43474E] focus:border-[#00152F] focus:bg-white focus:ring-1 focus:ring-[#00152F]"
          />
        </label>
      </div>

      {usingDemoData && (
        <p className="mt-3 inline-block rounded bg-[#ECEEF1] px-3 py-1.5 text-xs font-semibold text-[#43474E]">
          Showing sample listings for frontend testing.
        </p>
      )}
      {loading && <p className="mt-3 text-sm text-[#43474E]">Loading your listings...</p>}
      {notice && (
        <p
          role="status"
          className="mt-3 rounded border border-[#86EFAC] bg-[#DCFCE7] px-3.5 py-2.5 text-sm font-semibold text-[#14532D]"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-xl border border-[#C4C6CF]/60 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#C4C6CF]/60 bg-[#F2F4F7] text-[11px] font-bold uppercase tracking-wider text-[#43474E]">
                <th className="px-4 py-3">Property ID</th>
                <th className="px-3 py-3">Listing Title</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Price (Rs.)</th>
                <th className="px-3 py-3">Date Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40">
              {rows.map((l) => {
                const picture = l.img || l.image;
                return (
                  <tr key={l.id} className="text-sm text-[#43474E] transition hover:bg-[#F7F9FC]">
                    <td className="px-4 py-3 font-bold text-[#00152F]">
                      {l.code ?? (typeof l.id === "number" ? `#R${l.id}` : `#R${101 + list.indexOf(l)}`)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        {picture ? (
                          <img src={picture} alt={l.type} className="h-12 w-16 shrink-0 rounded-lg object-cover ring-1 ring-[#C4C6CF]/60" />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-[#ECEEF1] text-[10px] text-[#74777F]">
                            No image
                          </div>
                        )}
                        <span className="max-w-[160px] font-bold text-[#191C1E]">{l.title || l.type}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-block rounded px-2.5 py-0.5 text-[11px] font-bold ${badgeStyles[l.status] ?? badgeStyles.Inactive}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-bold tabular-nums text-[#00152F]">{plainPrice(l.price)}</td>
                    <td className="px-3 py-3 text-[#43474E]">{formatDate(l.createdAt)}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Actions for ${l.title || l.type}`}
                        value=""
                        onChange={(e) => handleAction(l, e.target.value)}
                        className="w-32 rounded-full border border-[#C4C6CF] bg-white px-3 py-1.5 text-xs font-bold text-[#00152F] outline-none transition hover:border-[#00152F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]"
                      >
                        <option value="" disabled>Actions</option>
                        <option value="edit">Edit</option>
                        {["Inactive", "Occupied"].includes(l.status) && <option value="Active">Set Active</option>}
                        {l.status !== "Inactive" && <option value="Inactive">Set Inactive</option>}
                        {l.status !== "Occupied" && <option value="Occupied">Mark Occupied</option>}
                        <option value="delete">Delete</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!loading && rows.length === 0 && (
          <p className="p-6 text-center text-sm text-[#43474E]">
            {list.length === 0 ? "You have no listings yet." : "No listings match your search."}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}
