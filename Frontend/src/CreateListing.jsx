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

// ---------- Turn any listing (sample, server, or saved in this browser) into form values ----------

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
  "w-full rounded-lg border border-black/20 bg-[#D9D9D9] px-5 py-3.5 text-lg text-black outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-[#E5B95C]";
const labelClass = "mb-2 block text-lg font-bold";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-4 text-lg font-bold">
      <span className="relative h-11 w-11 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer h-full w-full cursor-pointer appearance-none rounded-lg border border-black/20 bg-[#D9D9D9] checked:bg-[#3A86D8]"
        />
        <FiCheck className="pointer-events-none absolute inset-0 m-auto hidden text-2xl text-white peer-checked:block" />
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

  // Where to go after saving / Back: stay on test pages when testing.
  const home = isTesting ? "/test-owner" : "/owner-home";

  // The listing passed from the card or table, else (in test mode) the one saved in this browser.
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
    <div className="flex min-h-screen flex-col bg-linear-to-b from-[#0A4682] from-40% to-[#1B73C4] font-['Albert_Sans',sans-serif] text-white">
      {/* Top bar */}
      <header className="border-b border-white/40">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-6 md:px-12">
          <div className="flex flex-wrap items-center gap-6 md:gap-12">
            <Link to={home}>
              <img src="/images/logo.png" alt="boarding.lk" className="h-[60px] w-[140px] object-contain md:h-[90px] md:w-[220px]" />
            </Link>
            <h1 className="text-2xl font-bold text-[#E5B95C] md:text-4xl">
              {isEditing ? "Edit Listing" : "Create New Listing"}
            </h1>
          </div>

          <div className="relative">
            <button onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5B800]">
                <FiUser className="text-3xl text-white" />
              </span>
              <span className="text-xl">Owner</span>
              <FiChevronDown />
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-lg bg-white text-black shadow-lg">
                <Link to={home} className="block px-4 py-2 hover:bg-gray-100">My Home</Link>
                <button onClick={logout} className="block w-full px-4 py-2 text-left hover:bg-gray-100">Logout</button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Form */}
      <main className="flex-1">
        {loadingExisting ? (
          <p className="mx-auto w-full max-w-[1280px] px-6 py-10 text-lg md:px-12">Loading listing...</p>
        ) : (
        <form
          onSubmit={(e) => { e.preventDefault(); save("published"); }}
          className="mx-auto grid w-full max-w-[1280px] gap-x-16 gap-y-8 px-6 py-10 md:grid-cols-2 md:px-12"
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

            <fieldset className="pt-4">
              <legend className="mb-6 text-lg font-bold">Facilities</legend>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {facilityOptions.map((f) => (
                  <Checkbox key={f} label={f} checked={form.facilities.includes(f)} onChange={() => toggle("facilities", f)} />
                ))}
              </div>
            </fieldset>

            <Link
              to={home}
              className="mt-6 inline-block w-40 rounded-lg bg-[#8CBBEB] py-3.5 text-center text-xl font-bold text-black hover:bg-[#79aee4]"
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
              <label htmlFor="rent" className={labelClass}>Rent(Rs)</label>
              <div className="flex gap-4">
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
                <select aria-label="Rent period" value={form.rentPeriod} onChange={update("rentPeriod")} className={`${inputClass} max-w-[200px]`}>
                  {rentPeriods.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            <fieldset className="pt-4">
              <legend className="mb-4 text-lg font-bold">Gender preference</legend>
              <div className="flex gap-12">
                {genderOptions.map((g) => (
                  <Checkbox key={g} label={g} checked={form.genderPreference.includes(g)} onChange={() => toggle("genderPreference", g)} />
                ))}
              </div>
              <p className="mt-2 text-sm text-white/80">Leave both unticked, or tick both, if anyone can apply.</p>
            </fieldset>

            <div>
              <p className="mb-2 text-lg font-bold">Upload images</p>
              <ImageUploader images={images} onChange={setImages} />
            </div>

            <div className="flex flex-wrap gap-8 pt-4">
              <button
                type="button"
                onClick={() => save("draft")}
                className="w-48 rounded-xl border-2 border-black bg-[#D9D9D9] py-4 text-lg text-black hover:bg-white"
              >
                Save as Draft
              </button>
              <button className="w-48 rounded-xl bg-[#8CBBEB] py-4 text-xl font-bold text-black hover:bg-[#79aee4]">
                {isEditing ? "Save Changes" : "Publish"}
              </button>
            </div>

            {message && <p role="status" className="font-semibold text-[#E5B95C]">{message}</p>}
          </div>
        </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
