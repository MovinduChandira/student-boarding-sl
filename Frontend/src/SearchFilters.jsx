const roomTypes = [
  "Single Room",
  "Shared Room",
  "Entire Room",
];

const genders = ["Male", "Female"];
const facilities = ["Wi-Fi", "AC", "Parking", "Food"];

export default function SearchFilters({
  filters,
  setFilters,
}) {
  const update = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggle = (key, value) => {
    const selected = filters[key];
    update(
      key,
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  };

  return (
    <aside className="glass-panel rounded-2xl p-4 text-[#1E3A5F]">
      <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-[#5B86C9]">
        Filters
      </h3>

      {/* Distance */}
      <div className="mb-5">
        <label className="mb-2 block text-xs font-bold text-[#2C4A70]">
          Distance (Km)
        </label>
        <input
          type="range"
          min="0"
          max="10"
          step="0.5"
          value={filters.distance}
          onChange={(e) =>
            update("distance", Number(e.target.value))
          }
          className="w-full accent-[#5B86C9]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#557094]">
          <span>0 km</span>
          <span className="font-bold text-[#4B75BA]">{filters.distance} km</span>
        </div>
      </div>

      {/* Room Type */}
      <div className="mb-5">
        <h4 className="mb-2 text-xs font-bold text-[#2C4A70]">Room Type</h4>
        {roomTypes.map((type) => (
          <label
            key={type}
            className="mb-2 flex cursor-pointer items-center gap-2.5 text-xs text-[#2C4A70] hover:text-[#1E3A5F]"
          >
            <input
              type="checkbox"
              checked={filters.roomTypes.includes(type)}
              onChange={() => toggle("roomTypes", type)}
              className="h-3.5 w-3.5 rounded accent-[#5B86C9]"
            />
            {type}
          </label>
        ))}
      </div>

      {/* Gender */}
      <div className="mb-5">
        <h4 className="mb-2 text-xs font-bold text-[#2C4A70]">
          Gender Preference
        </h4>
        {genders.map((gender) => (
          <label
            key={gender}
            className="mb-2 flex cursor-pointer items-center gap-2.5 text-xs text-[#2C4A70] hover:text-[#1E3A5F]"
          >
            <input
              type="checkbox"
              checked={filters.genders.includes(gender)}
              onChange={() => toggle("genders", gender)}
              className="h-3.5 w-3.5 rounded accent-[#5B86C9]"
            />
            {gender}
          </label>
        ))}
      </div>

      {/* Monthly Rent */}
      <div className="mb-5">
        <label className="mb-2 block text-xs font-bold text-[#2C4A70]">
          Maximum Monthly Rent (Rs.)
        </label>
        <input
          type="range"
          min="2000"
          max="20000"
          step="500"
          value={filters.maxRent}
          onChange={(e) =>
            update("maxRent", Number(e.target.value))
          }
          className="w-full accent-[#5B86C9]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#557094]">
          <span>Rs. 2,000</span>
          <span className="font-bold text-[#4B75BA]">Rs. {filters.maxRent.toLocaleString()}</span>
        </div>
      </div>

      {/* Facilities */}
      <div className="mb-5">
        <h4 className="mb-2 text-xs font-bold text-[#2C4A70]">
          Facilities
        </h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {facilities.map((facility) => (
            <label
              key={facility}
              className="flex cursor-pointer items-center gap-2 text-[#2C4A70] hover:text-[#1E3A5F]"
            >
              <input
                type="checkbox"
                checked={filters.facilities.includes(facility)}
                onChange={() => toggle("facilities", facility)}
                className="h-3.5 w-3.5 rounded accent-[#5B86C9]"
              />
              {facility}
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          setFilters({
            distance: 10,
            roomTypes: [],
            genders: [],
            maxRent: 20000,
            facilities: [],
          })
        }
        className="w-full rounded-xl bg-[#5B86C9] py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4A75BA]"
      >
        Clear Filters
      </button>
    </aside>
  );
}
