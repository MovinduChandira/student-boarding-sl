const roomTypes = [
  "Single Room",
  "Twin Room",
  "Shared Room",
  "Shared Dorm",
  "Private Annex",
];

const areas = [
  "All Areas",
  "Wijerama",
  "Gangodawila",
  "Nugegoda",
  "Maharagama",
];

const genders = ["Male", "Female"];
const facilities = [
  "Wi-Fi",
  "AC",
  "Kitchen",
  "Parking",
  "Attached washroom",
  "Meal provided",
  "Cooking allowed",
];

export const DEFAULT_FILTERS = {
  area: "All Areas",
  distance: 15,
  roomTypes: [],
  genders: [],
  maxRent: 50000,
  facilities: [],
};

export default function SearchFilters({ filters, setFilters }) {
  const update = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggle = (key, value) => {
    const selected = filters[key] || [];
    update(
      key,
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  };

  return (
    <aside className="rounded-xl border border-[#C4C6CF]/60 bg-white p-5 text-[#191C1E] shadow-sm">
      <div className="mb-4 flex items-center justify-between border-b border-[#C4C6CF]/40 pb-3">
        <h2 className="text-base font-bold text-[#00152F]">Filters</h2>
        <button
          type="button"
          onClick={() => setFilters({ ...DEFAULT_FILTERS })}
          className="text-xs font-semibold text-[#00152F] hover:underline"
        >
          Reset All
        </button>
      </div>

      {/* Location / Area */}
      <label className="mb-5 block">
        <span className="mb-1.5 block text-xs font-bold text-[#191C1E]">Location / Area</span>
        <select
          value={filters.area || "All Areas"}
          onChange={(e) => update("area", e.target.value)}
          className="w-full rounded-lg border border-[#C4C6CF] bg-white px-3 py-2 text-xs font-semibold text-[#191C1E] outline-none focus:border-[#00152F]"
        >
          {areas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      {/* Distance */}
      <div className="mb-5">
        <label className="mb-2 block text-xs font-bold text-[#191C1E]">
          Distance from Campus (km)
        </label>
        <input
          type="range"
          min="0"
          max="15"
          step="0.5"
          value={filters.distance}
          onChange={(e) => update("distance", Number(e.target.value))}
          className="w-full accent-[#00152F]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#43474E]">
          <span>0 km</span>
          <span className="font-bold text-[#00152F]">Up to {filters.distance} km</span>
        </div>
      </div>

      {/* Room Type */}
      <div className="mb-5">
        <h3 className="mb-2 text-xs font-bold text-[#191C1E]">Room Type</h3>
        {roomTypes.map((type) => (
          <label
            key={type}
            className="mb-2 flex cursor-pointer items-center gap-2.5 text-xs text-[#43474E] hover:text-[#191C1E]"
          >
            <input
              type="checkbox"
              checked={filters.roomTypes.includes(type)}
              onChange={() => toggle("roomTypes", type)}
              className="h-3.5 w-3.5 rounded accent-[#00152F]"
            />
            {type}
          </label>
        ))}
      </div>

      {/* Gender */}
      <div className="mb-5">
        <h3 className="mb-2 text-xs font-bold text-[#191C1E]">Gender Preference</h3>
        {genders.map((gender) => (
          <label
            key={gender}
            className="mb-2 flex cursor-pointer items-center gap-2.5 text-xs text-[#43474E] hover:text-[#191C1E]"
          >
            <input
              type="checkbox"
              checked={filters.genders.includes(gender)}
              onChange={() => toggle("genders", gender)}
              className="h-3.5 w-3.5 rounded accent-[#00152F]"
            />
            {gender}
          </label>
        ))}
      </div>

      {/* Monthly Rent */}
      <div className="mb-5">
        <label className="mb-2 block text-xs font-bold text-[#191C1E]">
          Maximum Monthly Rent (Rs.)
        </label>
        <input
          type="range"
          min="2000"
          max="50000"
          step="500"
          value={filters.maxRent}
          onChange={(e) => update("maxRent", Number(e.target.value))}
          className="w-full accent-[#00152F]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#43474E]">
          <span>Rs. 2,000</span>
          <span className="font-bold text-[#00152F]">
            Rs. {Number(filters.maxRent).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Facilities */}
      <div className="mb-5">
        <h3 className="mb-2 text-xs font-bold text-[#191C1E]">Facilities</h3>
        <div className="grid grid-cols-1 gap-2 text-xs">
          {facilities.map((facility) => (
            <label
              key={facility}
              className="flex cursor-pointer items-center gap-2 text-[#43474E] hover:text-[#191C1E]"
            >
              <input
                type="checkbox"
                checked={filters.facilities.includes(facility)}
                onChange={() => toggle("facilities", facility)}
                className="h-3.5 w-3.5 rounded accent-[#00152F]"
              />
              {facility}
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFilters({ ...DEFAULT_FILTERS })}
        className="w-full rounded-lg bg-[#00152F] py-2.5 text-xs font-bold text-white transition hover:bg-[#0F2A4A]"
      >
        Clear Filters
      </button>
    </aside>
  );
}
