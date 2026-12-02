import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { listingsApi } from "./api.js";
import { getOwnerListings, saveListing, deleteListing } from "./listingsStore.js";

const badgeStyles = {
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Pending: "border-[#CFE0F5] bg-[#EAF3FC] text-[#4C75B5]",
  Occupied: "border-indigo-200 bg-indigo-50 text-indigo-700",
  Featured: "border-[#CFE0F5] bg-[#F2F7FD] text-[#5B86C9]",
  Inactive: "border-slate-200 bg-slate-100 text-slate-600",
  Rejected: "border-rose-200 bg-rose-50 text-rose-700",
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
      <div>
        <h1 className="text-xl font-extrabold text-[#1E3A5F] md:text-2xl">
          My Listings
        </h1>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isTesting ? "/test-create-listing" : "/create-listing"}
          className="inline-block rounded-xl bg-[#5B86C9] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]"
        >
          + Add New Listings
        </Link>

        <label className="glass-panel flex w-full max-w-[320px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-[#1E3A5F]">
          <FiSearch className="shrink-0 text-sm text-[#5B86C9]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search my listings"
            className="w-full bg-transparent text-sm text-[#1E3A5F] outline-none placeholder:text-[#7E99B8]"
          />
        </label>
      </div>

      {usingDemoData && (
        <p className="glass-subtle mt-3 inline-block rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#4C75B5]">
          Showing sample listings for frontend testing.
        </p>
      )}
      {loading && <p className="mt-3 text-xs text-[#5B7A9F]">Loading your listings...</p>}
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      <div className="glass-panel mt-5 overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#DCE8F8] bg-[#EAF3FC]/80 text-[11px] font-extrabold uppercase tracking-wider text-[#4C75B5]">
                <th className="px-4 py-3">Property ID</th>
                <th className="px-3 py-3">Listing Title</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Price (Rs.)</th>
                <th className="px-3 py-3">Date Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8F8]/70">
              {rows.map((l) => {
                const picture = l.img || l.image;
                return (
                  <tr key={l.id} className="text-xs text-[#4B6B94] transition hover:bg-[#EAF3FC]/55">
                    <td className="px-4 py-3 font-bold text-[#4C75B5]">
                      {l.code ?? (typeof l.id === "number" ? `#R${l.id}` : `#R${101 + list.indexOf(l)}`)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        {picture ? (
                          <img src={picture} alt={l.type} className="h-12 w-16 shrink-0 rounded-lg object-cover ring-1 ring-[#DCE8F8]" />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FC] text-[10px] text-[#7E99B8]">
                            No image
                          </div>
                        )}
                        <span className="max-w-[160px] font-bold text-[#1E3A5F]">{l.title || l.type}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeStyles[l.status] ?? badgeStyles.Inactive}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-bold text-[#1E3A5F]">{plainPrice(l.price)}</td>
                    <td className="px-3 py-3 text-[#6E8AB0]">{formatDate(l.createdAt)}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Actions for ${l.title || l.type}`}
                        value=""
                        onChange={(e) => handleAction(l, e.target.value)}
                        className="w-32 rounded-lg border border-[#CFE0F5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E3A5F] shadow-xs outline-none focus:ring-2 focus:ring-[#5B86C9]/25"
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
          <p className="p-6 text-center text-sm text-[#5B7A9F]">
            {list.length === 0 ? "You have no listings yet." : "No listings match your search."}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}
