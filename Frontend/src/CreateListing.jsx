import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiCheck, FiArrowLeft } from "react-icons/fi";
import DashboardLayout from "./DashboardLayout.jsx";
import { listingsApi } from "./api.js";
import ImageUploader from "./ImageUploader.jsx";
import { getListing, saveListing, newId } from "./listingsStore.js";
import { publishGate, consumePublish } from "./ownerPlan.js";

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
  "w-full rounded-[10px] border border-[#C4C6CF] bg-white px-3.5 py-2.5 text-sm text-[#191C1E] outline-none transition-colors placeholder:text-[#74777F] focus:border-[#00152F] focus:ring-1 focus:ring-[#00152F]";
const labelClass = "mb-1.5 block text-xs font-semibold text-[#191C1E]";
const sectionClass =
  "flex flex-col gap-4 rounded-xl border border-[#C4C6CF]/60 bg-white p-6 shadow-sm";
const sectionTitle =
  "border-b border-[#C4C6CF]/40 pb-2 text-lg font-bold text-[#00152F]";
const outlineBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#C4C6CF] bg-white px-5 py-2.5 text-sm font-bold text-[#191C1E] transition hover:bg-[#F2F4F7]";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#C4C6CF]/60 bg-[#F2F4F7]/40 p-3 text-xs font-semibold text-[#191C1E] transition hover:border-[#00152F]/40">
      <span className="relative h-4 w-4 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer h-full w-full cursor-pointer appearance-none rounded border border-[#74777F] bg-white checked:border-[#00152F] checked:bg-[#00152F]"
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

  const [message, setMessage] = useState(location.state?.notice ?? "");
  // Is the listing being edited still a draft? (unknown status => treated as already live, never gated)
  const [isDraft, setIsDraft] = useState(Boolean(initialListing && /draft|inactive/i.test(String(initialListing.status ?? ""))));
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
        setIsDraft(/draft|inactive/i.test(String(item.status ?? "")));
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

  async function save(status) {
    setMessage("");

    // Plan rules (frontend only): first listing is free, otherwise a plan must cover it.
    const needsCheck = status === "published" && (!isEditing || isDraft);
    const gate = needsCheck ? publishGate() : null;
    const payFirst = gate === "payment";
    const effStatus = payFirst ? "draft" : status; // save as a draft, then go pay
    const payPath = (listingId) =>
      `${isTesting ? "/test-owner-payment" : "/owner-payment"}?plan=basic${listingId ? `&listing=${listingId}` : ""}`;

    if (isTesting) {
      const savedLocally = saveListing({
        ...form,
        id: initialListing?.id ?? id ?? newId(),
        type: form.propertyType,
        place: form.address,
        price: `Rs. ${Number(form.rent || 0).toLocaleString()}/ ${periodWord[form.rentPeriod] ?? "month"}`,
        status:
          effStatus === "draft"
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
      if (gate) consumePublish(gate);
      if (payFirst) {
        navigate(payPath(initialListing?.id ?? id ?? null));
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
    data.append("status", effStatus);
    if (isEditing) {
      const existingImages = images.filter((img) => !img.file && img.url).map((img) => img.url);
      data.append("existingImages", JSON.stringify(existingImages));
    }
    images.forEach((img) => img.file && data.append("images", img.file));

    try {
      const targetId = id ?? initialListing?.id;
      if (isEditing && targetId) {
        await listingsApi.update(targetId, data);
        if (payFirst) {
          navigate(payPath(targetId));
          return;
        }
        if (gate) consumePublish(gate);
        setMessage(
          status === "draft"
            ? "Draft saved successfully."
            : "Changes saved! Listing sent to Admin for verification."
        );
        if (status === "published") setTimeout(() => navigate(home), 1500);
      } else {
        const created = await listingsApi.create(data);
        if (payFirst) {
          navigate(payPath(created?.id ?? created?._id ?? created?.listing?.id ?? created?.data?.id ?? null));
          return;
        }
        if (gate) consumePublish(gate);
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
    <DashboardLayout role="owner">
      <div className="max-w-5xl">
        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C4C6CF]/60 pb-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#191C1E]">
              {isEditing ? "Edit Listing" : "Add New Listing"}
            </h1>
            <p className="text-sm text-[#43474E]">
              Publish verified room details, photos, facilities, and location
            </p>
          </div>
          <Link to={home} className={`${outlineBtn} text-[#00152F]`}>
            <FiArrowLeft aria-hidden="true" />
            Back to Overview
          </Link>
        </div>

        <div className="mt-6">
          {loadingExisting ? (
            <div className="rounded-xl border border-[#C4C6CF]/60 bg-white p-6 text-center text-sm text-[#43474E]">
              Loading listing...
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save("published");
              }}
              className="flex flex-col gap-6"
            >
              {/* 1. Property details */}
              <section className={sectionClass}>
                <h2 className={sectionTitle}>1. Property Details &amp; Description</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label htmlFor="title" className={labelClass}>Boarding Name</label>
                    <input
                      id="title"
                      value={form.title}
                      onChange={update("title")}
                      placeholder="e.g., Wijerama Heights Residence"
                      required
                      className={inputClass}
                    />
                  </div>

                  <fieldset className="md:col-span-2">
                    <legend className={labelClass}>Gender preference</legend>
                    <div className="flex flex-wrap gap-3">
                      {genderOptions.map((g) => (
                        <Checkbox key={g} label={g} checked={form.genderPreference.includes(g)} onChange={() => toggle("genderPreference", g)} />
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-[#43474E]">Leave both unticked, or tick both, if anyone can apply.</p>
                  </fieldset>

                  <div className="md:col-span-2">
                    <label htmlFor="description" className={labelClass}>Property Description</label>
                    <textarea
                      id="description"
                      rows={3}
                      value={form.description}
                      onChange={update("description")}
                      placeholder="Describe room size, study furniture, security, and walking distance to campus..."
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* 2. Room type, pricing */}
              <section className={sectionClass}>
                <h2 className={sectionTitle}>2. Room Types, Pricing &amp; Availability</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label htmlFor="type" className={labelClass}>Room Type</label>
                    <select id="type" value={form.propertyType} onChange={update("propertyType")} className={inputClass}>
                      {propertyTypes.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="rent" className={labelClass}>Rent (Rs.)</label>
                    <input
                      id="rent"
                      type="number"
                      min="0"
                      value={form.rent}
                      onChange={update("rent")}
                      placeholder="15000"
                      required
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="period" className={labelClass}>Rent Period</label>
                    <select id="period" value={form.rentPeriod} onChange={update("rentPeriod")} className={inputClass}>
                      {rentPeriods.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
              </section>

              {/* 3. Facilities */}
              <section className={sectionClass}>
                <h2 className={sectionTitle}>3. Available Facilities</h2>
                <fieldset>
                  <legend className="sr-only">Facilities</legend>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {facilityOptions.map((f) => (
                      <Checkbox key={f} label={f} checked={form.facilities.includes(f)} onChange={() => toggle("facilities", f)} />
                    ))}
                  </div>
                </fieldset>
              </section>

              {/* 4. Photos & location */}
              <section className={sectionClass}>
                <h2 className={sectionTitle}>4. Boarding Photographs &amp; Location</h2>
                <div>
                  <p className={labelClass}>Upload images</p>
                  <ImageUploader images={images} onChange={setImages} />
                </div>
                <div>
                  <label htmlFor="address" className={labelClass}>Street Address</label>
                  <input
                    id="address"
                    value={form.address}
                    onChange={update("address")}
                    placeholder="e.g., 18/A Soratha Mawatha, Gangodawila, Nugegoda"
                    required
                    className={inputClass}
                  />
                </div>
              </section>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {message ? (
                  <p role="status" className="rounded-[10px] border border-[#86EFAC] bg-[#DCFCE7] px-4 py-2 text-sm font-semibold text-[#14532D]">
                    {message}
                  </p>
                ) : (
                  <span />
                )}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <Link to={home} className={outlineBtn}>Cancel</Link>
                  <button type="button" onClick={() => save("draft")} className={outlineBtn}>
                    Save as Draft
                  </button>
                  <button className="rounded-[10px] bg-[#00152F] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#0F2A4A]">
                    {isEditing ? "Save Changes" : "Add & Publish Listing"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}