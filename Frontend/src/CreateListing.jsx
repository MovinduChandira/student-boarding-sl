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

function toGenderList(value) {
  const raw = toList(value)
    .map((v) => String(v || "").trim().toLowerCase())
    .filter(Boolean);
  if (raw.includes("any") || (raw.some((t) => t === "male") && raw.some((t) => t === "female"))) {
    return ["Male", "Female"];
  }
  const result = [];
  if (raw.some((t) => t === "male")) result.push("Male");
  if (raw.some((t) => t === "female")) result.push("Female");
  return result;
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
    genderPreference: toGenderList(item.genderPreference ?? item.genders ?? item.gender),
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
  "w-full rounded-xl border border-[#CFE0F5] bg-white px-3.5 py-2 text-sm text-[#1E3A5F] shadow-xs outline-none placeholder:text-[#7E99B8] focus:border-[#5B86C9] focus:ring-2 focus:ring-[#5B86C9]/20";
const labelClass = "mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-[#4C75B5]";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="glass-subtle flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#1E3A5F] transition hover:border-[#8AB0E6] hover:bg-[#EAF3FC]">
      <span className="relative h-4 w-4 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer h-full w-full cursor-pointer appearance-none rounded border border-[#A4C4EE] bg-white checked:border-[#5B86C9] checked:bg-[#5B86C9]"
        />
        <FiCheck className="pointer-events-none absolute inset-0 m-auto hidden text-[10px] text-white peer-checked:block" />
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
    <div className="app-bg flex min-h-screen flex-col text-[#1E3A5F]">
      {/* Top bar */}
      <header className="pastel-blue-surface border-x-0 border-t-0 text-white">
        <div className="mx-auto flex w-full max-w-[1140px] flex-wrap items-center justify-between gap-3 px-5 py-3 md:px-8">
          <div className="flex flex-wrap items-center gap-5 md:gap-8">
            <Link to={home}>
              <img src="/images/logo.png" alt="boarding.lk" className="h-[40px] w-auto object-contain md:h-[44px]" />
            </Link>
            <h1 className="text-xl font-extrabold text-white md:text-2xl">
              {isEditing ? "Edit Listing" : "Create New Listing"}
            </h1>
          </div>

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-full border border-white/25 bg-white/15 py-1 pl-1 pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#4C75B5] shadow-xs">
                <FiUser className="text-sm" />
              </span>
              <span className="text-xs font-bold text-white">Owner</span>
              <FiChevronDown className="text-xs text-white/90" />
            </button>
            {menuOpen && (
              <div className="glass-panel absolute right-0 z-10 mt-2 w-40 overflow-hidden rounded-xl bg-white/95 text-[#1E3A5F] shadow-lg">
                <Link to={home} className="block px-3.5 py-2 text-xs font-medium hover:bg-[#EAF3FC]">My Home</Link>
                <button onClick={logout} className="block w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50">Logout</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Form */}
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 py-6 md:px-8">
        {loadingExisting ? (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-[#5B7A9F]">Loading listing...</div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save("published");
            }}
            className="glass-panel grid gap-x-8 gap-y-5 rounded-2xl p-5 md:grid-cols-2 md:p-7"
          >
            {/* Left column */}
            <div className="space-y-4">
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

              <fieldset className="pt-1">
                <legend className={labelClass}>Facilities</legend>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {facilityOptions.map((f) => (
                    <Checkbox key={f} label={f} checked={form.facilities.includes(f)} onChange={() => toggle("facilities", f)} />
                  ))}
                </div>
              </fieldset>

              <Link
                to={home}
                className="glass-subtle mt-2 inline-block rounded-xl px-6 py-2 text-center text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC]"
              >
                Back
              </Link>
            </div>

            {/* Right column */}
            <div className="space-y-4">
              <div>
                <label htmlFor="type" className={labelClass}>Property Type</label>
                <select id="type" value={form.propertyType} onChange={update("propertyType")} className={inputClass}>
                  {propertyTypes.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="rent" className={labelClass}>Rent (Rs.)</label>
                <div className="flex gap-2.5">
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
                  <select aria-label="Rent period" value={form.rentPeriod} onChange={update("rentPeriod")} className={`${inputClass} max-w-[140px]`}>
                    {rentPeriods.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <fieldset className="pt-1">
                <legend className={labelClass}>Gender preference</legend>
                <div className="mt-2 flex flex-wrap gap-3">
                  {genderOptions.map((g) => (
                    <Checkbox key={g} label={g} checked={form.genderPreference.includes(g)} onChange={() => toggle("genderPreference", g)} />
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-[#6E8AB0]">Leave both unticked, or tick both, if anyone can apply.</p>
              </fieldset>

              <div>
                <p className={labelClass}>Upload images</p>
                <ImageUploader images={images} onChange={setImages} />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => save("draft")}
                  className="glass-subtle flex-1 rounded-xl px-5 py-2.5 text-xs font-bold text-[#4C75B5] transition hover:bg-[#EAF3FC]"
                >
                  Save as Draft
                </button>
                <button className="flex-1 rounded-xl bg-[#5B86C9] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4C75B5]">
                  {isEditing ? "Save Changes" : "Publish"}
                </button>
              </div>

              {message && (
                <p role="status" className="rounded-xl border border-[#CFE0F5] bg-[#EAF3FC] px-3.5 py-2.5 text-xs font-semibold text-[#1E3A5F]">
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
