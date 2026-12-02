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
    <aside className="glass-panel rounded-2xl p-5 text-slate-900">
      <h3 className="mb-5 text-base font-extrabold uppercase tracking-wider text-blue-600">
        Filters
      </h3>

      {/* Distance */}
      <div className="mb-6">
        <label className="mb-3 block text-sm font-bold text-slate-800">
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
          className="w-full accent-blue-600"
        />
        <div className="mt-1 flex justify-between text-xs text-slate-500">
          <span>0 km</span>
          <span className="font-bold text-blue-600">{filters.distance} km</span>
        </div>
      </div>

      {/* Room Type */}
      <div className="mb-6">
        <h4 className="mb-3 text-sm font-bold text-slate-800">Room Type</h4>
        {roomTypes.map((type) => (
          <label
            key={type}
            className="mb-2.5 flex cursor-pointer items-center gap-3 text-sm text-slate-700 hover:text-slate-900"
          >
            <input
              type="checkbox"
              checked={filters.roomTypes.includes(type)}
              onChange={() => toggle("roomTypes", type)}
              className="h-4 w-4 rounded accent-blue-600"
            />
            {type}
          </label>
        ))}
      </div>

      {/* Gender */}
      <div className="mb-6">
        <h4 className="mb-3 text-sm font-bold text-slate-800">
          Gender Preference
        </h4>
        {genders.map((gender) => (
          <label
            key={gender}
            className="mb-2.5 flex cursor-pointer items-center gap-3 text-sm text-slate-700 hover:text-slate-900"
          >
            <input
              type="checkbox"
              checked={filters.genders.includes(gender)}
              onChange={() => toggle("genders", gender)}
              className="h-4 w-4 rounded accent-blue-600"
            />
            {gender}
          </label>
        ))}
      </div>

      {/* Monthly Rent */}
      <div className="mb-6">
        <label className="mb-3 block text-sm font-bold text-slate-800">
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
          className="w-full accent-blue-600"
        />
        <div className="mt-1 flex justify-between text-xs text-slate-500">
          <span>Rs. 2,000</span>
          <span className="font-bold text-blue-600">Rs. {filters.maxRent.toLocaleString()}</span>
        </div>
      </div>

      {/* Facilities */}
      <div className="mb-6">
        <h4 className="mb-3 text-sm font-bold text-slate-800">
          Facilities
        </h4>
        <div className="grid grid-cols-2 gap-2.5 text-sm">
          {facilities.map((facility) => (
            <label
              key={facility}
              className="flex cursor-pointer items-center gap-2 text-slate-700 hover:text-slate-900"
            >
              <input
                type="checkbox"
                checked={filters.facilities.includes(facility)}
                onChange={() => toggle("facilities", facility)}
                className="h-4 w-4 rounded accent-blue-600"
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
        className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-sky-400"
      >
        Clear Filters
      </button>
    </aside>
  );
}
