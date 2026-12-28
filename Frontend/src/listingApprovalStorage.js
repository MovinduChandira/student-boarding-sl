// Bumped from "-v2" to "-v3" so browsers that already saved the old demo data
// (4 pending listings only) pick up the new approved and rejected samples.
const STORAGE_KEY = "boarding-admin-approvals-v3";

export const listingVerificationCriteria = [
  { id: "details", label: "Title, property type & description are accurate" },
  { id: "location", label: "Address / location details are valid" },
  { id: "rent", label: "Monthly rent & pricing are accurate" },
  { id: "facilities", label: "Facilities & gender preference are accurate" },
  { id: "images", label: "Room images are genuine & appropriate" },
];

const allChecked = {
  details: true,
  location: true,
  rent: true,
  facilities: true,
  images: true,
};

// Sample listings for frontend testing.
// Images are taken from Frontend/public/images.

const sampleListings = [
  {
    id: "BL001",
    title: "Modern Room near USJ",
    owner: "Nimal Perera",
    address: "Maharagama",
    propertyType: "Single Room",
    rent: 20000,
    rentPeriod: "Monthly",
    description: "Modern furnished room near the university.",
    facilities: ["WiFi", "Kitchen", "Parking"],
    genderPreference: ["Male", "Female"],
    image: "/images/single-room.jpg",
    status: "pending",
    submittedAt: "2026-11-18",
    rejectionReason: "",
  },
  {
    id: "BL002",
    title: "Special Shared Room",
    owner: "Nimal Perera",
    address: "Maharagama",
    propertyType: "Shared Room",
    rent: 20000,
    rentPeriod: "Monthly",
    description: "Comfortable shared boarding accommodation.",
    facilities: ["WiFi", "Meal provided"],
    genderPreference: ["Male"],
    image: "/images/shared-room.jpg",
    status: "pending",
    submittedAt: "2026-11-19",
    rejectionReason: "",
  },
  {
    id: "BL003",
    title: "Cozy Room for Girls",
    owner: "Nimal Perera",
    address: "Maharagama",
    propertyType: "Single Room",
    rent: 20000,
    rentPeriod: "Monthly",
    description: "Safe and comfortable boarding room for girls.",
    facilities: ["WiFi", "Kitchen"],
    genderPreference: ["Female"],
    image: "/images/twin-room.jpg",
    status: "pending",
    submittedAt: "2026-11-20",
    rejectionReason: "",
  },
  {
    id: "BL004",
    title: "Single Room",
    owner: "Nimal Perera",
    address: "Maharagama",
    propertyType: "Single Room",
    rent: 20000,
    rentPeriod: "Monthly",
    description: "Affordable single room with basic facilities.",
    facilities: ["WiFi", "Cooking allowed"],
    genderPreference: [],
    image: "/images/shared-dorm.jpg",
    status: "pending",
    submittedAt: "2026-11-21",
    rejectionReason: "",
  },

  // ---- Already reviewed (so the Approved and Rejected tabs are not empty) ----
  {
    id: "BL005",
    title: "Wijerama Study Wing",
    owner: "Rohan Wickramasinghe",
    address: "Wijerama Junction",
    propertyType: "Single Room",
    rent: 18000,
    rentPeriod: "Monthly",
    description: "Quiet single room with a study desk, close to the campus gate.",
    facilities: ["WiFi", "Attached washroom"],
    genderPreference: ["Male"],
    image: "/images/single-room.jpg",
    status: "approved",
    checks: allChecked,
    submittedAt: "2026-11-10",
    rejectionReason: "",
  },
  {
    id: "BL006",
    title: "Delkanda Girls Hostel",
    owner: "Sunethra Silva",
    address: "Delkanda, Nugegoda",
    propertyType: "Shared Room",
    rent: 14500,
    rentPeriod: "Monthly",
    description: "Shared hostel rooms for female students, meals available.",
    facilities: ["WiFi", "Meal provided"],
    genderPreference: ["Female"],
    image: "/images/shared-room.jpg",
    status: "approved",
    checks: allChecked,
    submittedAt: "2026-11-12",
    rejectionReason: "",
  },
  {
    id: "BL007",
    title: "Gangodawila Annex",
    owner: "Kasun Jayawardena",
    address: "Gangodawila, Nugegoda",
    propertyType: "Twin Room",
    rent: 16000,
    rentPeriod: "Monthly",
    description: "Twin room annex behind the main house.",
    facilities: ["WiFi", "Parking"],
    genderPreference: ["Male"],
    image: "/images/twin-room.jpg",
    status: "rejected",
    checks: { details: true, location: true },
    submittedAt: "2026-11-08",
    rejectionReason: "Photos do not match the room described. Please upload clear, recent pictures.",
  },
];

function copyListing(listing) {
  return {
    ...listing,
    facilities: [...listing.facilities],
    genderPreference: [...listing.genderPreference],
    checks: listing.checks ? { ...listing.checks } : listing.checks,
  };
}

// ====================================
// GET ALL LISTINGS
// ====================================

export function getApprovalListings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        // Keep existing approval decisions,
        // but update the images for sample listings.
        return parsed.map((listing) => {
          const sample = sampleListings.find(
            (item) => item.id === listing.id
          );

          return {
            ...listing,
            image: sample
              ? sample.image
              : listing.image,
          };
        });
      }
    }
  } catch (error) {
    console.error("Error loading listings:", error);
  }

  return sampleListings.map(copyListing);
}

// ====================================
// SAVE ALL LISTINGS
// ====================================

export function saveApprovalListings(listings) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(listings)
  );
}

// ====================================
// APPROVE OR REJECT LISTING
// ====================================

export function updateListingStatus(
  id,
  status,
  rejectionReason = "",
  checks = {}
) {
  const validStatuses = [
    "pending",
    "approved",
    "rejected",
  ];

  if (!validStatuses.includes(status)) {
    throw new Error("Invalid listing status");
  }

  const listings = getApprovalListings();

  const updated = listings.map((listing) => {
    if (listing.id !== id) {
      return listing;
    }

    return {
      ...listing,
      status,
      checks: status === "pending" ? {} : checks,
      rejectionReason:
        status === "rejected"
          ? rejectionReason
          : "",
    };
  });

  saveApprovalListings(updated);

  return updated;
}

// ====================================
// GET ADMIN APPROVAL STATISTICS
// ====================================

export function getApprovalStats() {
  const listings = getApprovalListings();

  return {
    total: listings.length,

    pending: listings.filter(
      (listing) => listing.status === "pending"
    ).length,

    approved: listings.filter(
      (listing) => listing.status === "approved"
    ).length,

    rejected: listings.filter(
      (listing) => listing.status === "rejected"
    ).length,
  };
}