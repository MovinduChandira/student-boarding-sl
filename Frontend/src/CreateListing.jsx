import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiCheck, FiChevronDown, FiUser } from "react-icons/fi";
import { Footer } from "./App.jsx";
import { listingsApi } from "./api.js";
import ImageUploader from "./ImageUploader.jsx";
import { getListing, saveListing, newId } from "./listingsStore.js";

const propertyTypes = ["Single Room", "Twin Room", "Shared Room", "Shared Dorm"];
const rentPeriods = ["Monthly", "Weekly", "Daily"];
const periodWord = { Monthly: "month", Weekly: "week", Daily: "day" };
const facilityOptions = ["WiFi", "AC", "Kitchen", "Parking", "Attached washroom", "Meal provided", "Cooking allowed"];
const genderOptions = ["Male", "Female"];

function parseRent(item) {
  if (item.rent !== undefined && item.rent !== null && item.rent !== "") return String(item.rent);
  const m = String(item.price ?? "").replace(/Rs\.?/i, "").match(/\d[\d,]*/);
  return m ? m[0].replace(/,/g, "") : "";
}

function parsePeriod(item) {
  if (item.rentPeriod) return item.rentPeriod;
  const p = String(item.price ?? "").toLowerCase();
  if (p.includes("week")) return "Weekly";
  if (p.includes("day")) return "Daily";
  return "Monthly";
}

function toList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      /* not JSON, fall through */
    }
    return value.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function toImages(item) {
  if (Array.isArray(item.images) && item.images.length) {
    return item.images.map((img, i) =>
      typeof img === "string"
        ? { id: `img-${i}`, name: `Image ${i + 1}`, url: img }
        : { id: img.id ?? `img-${i}`, name: img.name ?? `Image ${i + 1}`, url: img.url ?? img.path ?? "" }
    );
  }
  const single = item.img || item.image;
  return single ? [{ id: "img-0", name: "Current image", url: single }] : [];
}

function toFormValues(item) {
  return {
    title: item.title || item.name || item.type || "",
    address: item.address || item.place || item.location || "",
    description: item.description ?? "",
    propertyType: item.propertyType || item.type || propertyTypes[0],
    rent: parseRent(item),
    rentPeriod: parsePeriod(item),
    facilities: toList(item.facilities),
    genderPreference: toList(item.genderPreference ?? item.gender),
  };
}

const emptyForm = {
  title: "",
  address: "",
  description: "",
  propertyType: propertyTypes[0],
  rent: "",
  rentPeriod: rentPeriods[0],
  facilities: [],
  genderPreference: [],
};

const inputClass =
  "w-full rounded-xl border border-blue-200/80 bg-white px-4 py-3 text-base text-slate-900 shadow-xs outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25";
const labelClass = "mb-2 block text-xs font-extrabold uppercase tracking-wider text-blue-700";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="glass-subtle flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-blue-400 hover:bg-blue-50">
      <span className="relative h-5 w-5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer h-full w-full cursor-pointer appearance-none rounded-md border border-blue-300 bg-white checked:border-blue-600 checked:bg-blue-600"
        />
        <FiCheck className="pointer-events-none absolute inset-0 m-auto hidden text-xs text-white peer-checked:block" />
      </span>
      {label}
    </label>
  );
}

export default function CreateListing() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const isTesting =
    import.meta.env.DEV &&
    location.pathname.startsWith("/test-");

  const home = isTesting ? "/test-owner" : "/owner-home";

  const initialListing = location.state?.listing ?? (isTesting && id ? getListing(id) : null);
  const isEditing = Boolean(id || initialListing);

  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loadingExisting, setLoadingExisting] = useState(!isTesting && Boolean(id) && !location.state?.listing);
  const [images, setImages] = useState(initialListing ? toImages(initialListing) : []);
  const [form, setForm] = useState(initialListing ? toFormValues(initialListing) : emptyForm);

  useEffect(() => {
    if (isTesting || !id || location.state?.listing) return;
    let active = true;
    setLoadingExisting(true);
    listingsApi
      .getMyListing(id)
      .then((item) => {
        if (!active) return;
        setForm(toFormValues(item));
        setImages(toImages(item));
      })
      .catch((err) => {
        if (!active) return;
        setMessage(err.message || "Could not load listing.");
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [id, isTesting, location.state]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const toggle = (field, value) =>
    setForm((f) => ({
      ...f,
      [field]: f[field].includes(value) ? f[field].filter((v) => v !== value) : [...f[field], value],
    }));

  function logout() {
    localStorage.removeItem("user");
    navigate("/login");
  }

  async function save(status) {
    setMessage("");

    if (isTesting) {
      const savedLocally = saveListing({
        ...form,
        id: initialListing?.id ?? id ?? newId(),
        type: form.propertyType,
        place: form.address,
        price: `Rs. ${Number(form.rent || 0).toLocaleString()}/ ${periodWord[form.rentPeriod] ?? "month"}`,
        status:
          status === "draft"
            ? "Inactive"
            : ["Occupied", "Featured"].includes(initialListing?.status) ? initialListing.status : "Active",
        createdAt: initialListing?.createdAt ?? new Date().toISOString(),
        images: images.map(({ id: imgId, name, url }) => ({ id: imgId, name, url })),
        image: images[0]?.url,
      });
      if (!savedLocally) {
        setMessage("Could not save. Try fewer or smaller pictures.");
        return;
      }
      setMessage(
        isEditing
          ? "Changes saved."
          : status === "published"
            ? "Listing published! Delivered to Admin for approval."
            : "Draft saved successfully."
      );
      if (isEditing || status === "published") setTimeout(() => navigate(home), 1500);
      return;
    }

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) =>
      data.append(key, Array.isArray(value) ? JSON.stringify(value) : value)
    );
    data.append("status", status);
    if (isEditing) {
      const existingImages = images.filter((img) => !img.file && img.url).map((img) => img.url);
      data.append("existingImages", JSON.stringify(existingImages));
    }
    images.forEach((img) => img.file && data.append("images", img.file));

    try {
      const targetId = id ?? initialListing?.id;
      if (isEditing && targetId) {
        await listingsApi.update(targetId, data);
        setMessage(
          status === "draft"
            ? "Draft saved successfully."
            : "Changes saved! Listing sent to Admin for verification."
        );
        if (status === "published") setTimeout(() => navigate(home), 1500);
      } else {
        await listingsApi.create(data);
        setMessage(
          status === "published"
            ? "Listing published! Delivered to Admin for approval."
            : "Draft saved successfully."
        );
        if (status === "published") setTimeout(() => navigate(home), 1500);
      }
    } catch (err) {
      setMessage(err.message || "Failed to save listing. Please try again.");
    }
  }

  return (
    <div className="app-bg flex min-h-screen flex-col text-slate-900">
      {/* Top bar */}
      <header className="glass-blue border-x-0 border-t-0 text-white">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4 md:px-10">
          <div className="flex flex-wrap items-center gap-6 md:gap-10">
            <Link to={home}>
              <img src="/images/logo.png" alt="boarding.lk" className="h-[52px] w-auto object-contain md:h-[60px]" />
            </Link>
            <h1 className="text-2xl font-extrabold text-white md:text-3xl">
              {isEditing ? "Edit" : "Create New"}{" "}
              <span className="text-sky-200">Listing</span>
            </h1>
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              className="flex items-center gap-3 rounded-full border border-white/25 bg-white/10 py-1.5 pl-1.5 pr-4 backdrop-blur-md"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-blue-700 shadow-sm">
                <FiUser className="text-xl" />
              </span>
              <span className="text-sm font-bold text-white">Owner</span>
              <FiChevronDown className="text-sky-200" />
            </button>
            {menuOpen && (
              <div className="glass-panel absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-2xl bg-white/95 text-slate-800 shadow-2xl">
                <Link to={home} className="block px-4 py-2.5 text-sm font-medium hover:bg-blue-50">My Home</Link>
                <button onClick={logout} className="block w-full px-4 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50">Logout</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Form */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-10 md:px-10">
        {loadingExisting ? (
          <div className="glass-panel rounded-3xl p-8 text-center text-slate-600">Loading listing...</div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save("published");
            }}
            className="glass-panel grid gap-x-12 gap-y-7 rounded-3xl p-6 md:grid-cols-2 md:p-10"
          >
            {/* Left column */}
            <div className="space-y-6">
              <div>
                <label htmlFor="title" className={labelClass}>Title</label>
                <input id="title" value={form.title} onChange={update("title")} required className={inputClass} />
              </div>
              <div>
                <label htmlFor="address" className={labelClass}>Boarding Map Location</label>
                <input id="address" value={form.address} onChange={update("address")} placeholder="Address" required className={inputClass} />
              </div>
              <div>
                <label htmlFor="description" className={labelClass}>Description</label>
                <textarea id="description" rows={3} value={form.description} onChange={update("description")} className={inputClass} />
              </div>

              <fieldset className="pt-2">
                <legend className={labelClass}>Facilities</legend>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {facilityOptions.map((f) => (
                    <Checkbox key={f} label={f} checked={form.facilities.includes(f)} onChange={() => toggle("facilities", f)} />
                  ))}
                </div>
              </fieldset>

              <Link
                to={home}
                className="glass-subtle mt-4 inline-block rounded-xl px-8 py-3 text-center text-sm font-bold text-blue-800 transition hover:bg-blue-100"
              >
                Back
              </Link>
            </div>

            {/* Right column */}
            <div className="space-y-6">
              <div>
                <label htmlFor="type" className={labelClass}>Property Type</label>
                <select id="type" value={form.propertyType} onChange={update("propertyType")} className={inputClass}>
                  {propertyTypes.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="rent" className={labelClass}>Rent (Rs.)</label>
                <div className="flex gap-3">
                  <input
                    id="rent"
                    type="number"
                    min="0"
                    value={form.rent}
                    onChange={update("rent")}
                    placeholder="Amount"
                    required
                    className={inputClass}
                  />
                  <select aria-label="Rent period" value={form.rentPeriod} onChange={update("rentPeriod")} className={`${inputClass} max-w-[160px]`}>
                    {rentPeriods.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <fieldset className="pt-2">
                <legend className={labelClass}>Gender preference</legend>
                <div className="mt-2 flex flex-wrap gap-4">
                  {genderOptions.map((g) => (
                    <Checkbox key={g} label={g} checked={form.genderPreference.includes(g)} onChange={() => toggle("genderPreference", g)} />
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-500">Leave both unticked, or tick both, if anyone can apply.</p>
              </fieldset>

              <div>
                <p className={labelClass}>Upload images</p>
                <ImageUploader images={images} onChange={setImages} />
              </div>

              <div className="flex flex-wrap gap-4 pt-3">
                <button
                  type="button"
                  onClick={() => save("draft")}
                  className="glass-subtle flex-1 rounded-xl px-6 py-3.5 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
                >
                  Save as Draft
                </button>
                <button className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:from-blue-500 hover:to-sky-400">
                  {isEditing ? "Save Changes" : "Publish"}
                </button>
              </div>

              {message && (
                <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">
                  {message}
                </p>
              )}
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
