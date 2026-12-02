import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { listingsApi } from "./api.js";
import { getOwnerListings, saveListing, deleteListing } from "./listingsStore.js";

const badgeStyles = {
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Pending: "border-blue-200 bg-blue-50 text-blue-700",
  Occupied: "border-indigo-200 bg-indigo-50 text-indigo-700",
  Featured: "border-cyan-200 bg-cyan-50 text-cyan-700",
  Inactive: "border-slate-200 bg-slate-100 text-slate-700",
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
        <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
          Property Management
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900 md:text-4xl">
          My{" "}
          <span className="bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-transparent">
            Listings
          </span>
        </h1>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to={isTesting ? "/test-create-listing" : "/create-listing"}
          className="inline-block rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
        >
          + Add New Listings
        </Link>

        <label className="glass-panel flex w-full max-w-[400px] items-center gap-3 rounded-2xl px-4 py-2.5 text-slate-900">
          <FiSearch className="shrink-0 text-lg text-blue-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search my listings"
            className="w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
          />
        </label>
      </div>

      {usingDemoData && (
        <p className="glass-subtle mt-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold text-blue-700">
          Showing sample listings for frontend testing.
        </p>
      )}
      {loading && <p className="mt-4 text-slate-600">Loading your listings...</p>}
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      <div className="glass-panel mt-7 overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-blue-100 bg-blue-50/80 text-xs font-extrabold uppercase tracking-wider text-blue-700">
                <th className="px-6 py-4">Property ID</th>
                <th className="px-4 py-4">Listing Title</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4">Price (Rs.)</th>
                <th className="px-4 py-4">Date Created</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-100/70">
              {rows.map((l) => {
                const picture = l.img || l.image;
                return (
                  <tr key={l.id} className="text-sm text-slate-700 transition hover:bg-blue-50/50">
                    <td className="px-6 py-4 font-bold text-blue-700">
                      {l.code ?? (typeof l.id === "number" ? `#R${l.id}` : `#R${101 + list.indexOf(l)}`)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3.5">
                        {picture ? (
                          <img src={picture} alt={l.type} className="h-16 w-20 shrink-0 rounded-xl object-cover ring-1 ring-blue-100" />
                        ) : (
                          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xs text-slate-400">
                            No image
                          </div>
                        )}
                        <span className="max-w-[180px] font-bold text-slate-900">{l.title || l.type}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded-full border px-3.5 py-1 text-xs font-bold ${badgeStyles[l.status] ?? badgeStyles.Inactive}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-slate-900">{plainPrice(l.price)}</td>
                    <td className="px-4 py-4 text-slate-500">{formatDate(l.createdAt)}</td>
                    <td className="px-6 py-4">
                      <select
                        aria-label={`Actions for ${l.title || l.type}`}
                        value=""
                        onChange={(e) => handleAction(l, e.target.value)}
                        className="w-36 rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 shadow-xs outline-none focus:ring-2 focus:ring-blue-500/30"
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
          <p className="p-8 text-center text-base text-slate-500">
            {list.length === 0 ? "You have no listings yet." : "No listings match your search."}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}
