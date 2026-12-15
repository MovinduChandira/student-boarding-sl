// Small wrapper around fetch for the Boarding.lk backend.
// In development Vite proxies /api to http://localhost:5000 (see vite.config.js).
// For a deployed build, set VITE_API_URL (e.g. https://api.boarding.lk).
const BASE = import.meta.env.VITE_API_URL || "";

export async function api(path, { method = "GET", body } = {}) {
  let res;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: "include", // send/receive the httpOnly login cookie
      headers: isFormData ? undefined : (body ? { "Content-Type": "application/json" } : undefined),
      body: isFormData ? body : (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Something went wrong. Please try again.");
    err.status = res.status;
    err.errors = data.errors || {};
    throw err;
  }
  return data;
}

export const authApi = {
  login: (email, password) => api("/auth/login", { method: "POST", body: { email, password } }),
  register: (form) => api("/auth/register", { method: "POST", body: form }),
  logout: () => api("/auth/logout", { method: "POST" }),
  me: () => api("/auth/me"),
};

export const listingsApi = {
  create: (body) => api("/listings", { method: "POST", body }),
  getAll: (query) => api(`/listings${query ? `?q=${encodeURIComponent(query)}` : ""}`),
  getMyListings: () => api("/listings/mine"),
  getMyListing: (id) => api(`/listings/mine/${encodeURIComponent(id)}`),
  update: (id, body) => api(`/listings/${encodeURIComponent(id)}`, { method: "PUT", body }),
  updateMyStatus: (id, status) =>
    api(`/listings/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { status },
    }),
  delete: (id) => api(`/listings/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getAdminListings: (status) =>
    api(`/admin/listings${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  updateApprovalStatus: (id, status, rejectionReason, checks) =>
    api(`/admin/listings/${id}/status`, {
      method: "PATCH",
      body: { status, rejectionReason, checks },
    }),
};

export const profileApi = {
  get: () => api("/profile"),
  update: (data) => api("/profile", { method: "PUT", body: data }),
};

export const ownerVerificationApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.q) qs.set("q", params.q);
    const query = qs.toString();
    return api(`/admin/owner-verifications${query ? `?${query}` : ""}`);
  },
  update: (ownerId, payload) =>
    api(`/admin/owner-verifications/${ownerId}`, {
      method: "PATCH",
      body: payload,
    }),
};

export const adminUsersApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.role) qs.set("role", params.role);
    if (params.status) qs.set("status", params.status);
    if (params.q) qs.set("q", params.q);
    const query = qs.toString();
    return api(`/admin/users${query ? `?${query}` : ""}`);
  },
  update: (userId, payload) =>
    api(`/admin/users/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: payload,
    }),
  delete: (userId) =>
    api(`/admin/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),
};

export const adminDashboardApi = {
  get: () => api("/admin/dashboard"),
};

export const ownerPlanApi = {
  getPlans: () => api("/owner/plans"),
  selectPlan: (plan) =>
    api("/owner/plans/select", {
      method: "POST",
      body: { plan },
    }),
  getBilling: () => api("/owner/billing"),
  updateBilling: (data) =>
    api("/owner/billing", {
      method: "PUT",
      body: data,
    }),
  checkout: (payload) =>
    api("/owner/payments/checkout", {
      method: "POST",
      body: payload,
    }),
};

export const adminPaymentsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.planType && params.planType !== "all") qs.set("planType", params.planType);
    if (params.q) qs.set("q", params.q);
    const query = qs.toString();
    return api(`/admin/payments${query ? `?${query}` : ""}`);
  },
  updatePayment: (paymentId, action) =>
    api(`/admin/payments/${encodeURIComponent(paymentId)}`, {
      method: "PATCH",
      body: { action },
    }),
  refund: (paymentId, amount, reason) =>
    api(`/admin/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: "POST",
      body: { amount, reason },
    }),
  updatePlan: (planId, data) =>
    api(`/admin/payments/plans/${encodeURIComponent(planId)}`, {
      method: "PATCH",
      body: data,
    }),
  updateSubscription: (ownerPlanId, data) =>
    api(`/admin/payments/subscriptions/${encodeURIComponent(ownerPlanId)}`, {
      method: "PATCH",
      body: data,
    }),
};

export const reportsApi = {
  getMyRequests: () => api("/reports/my-requests"),
  createRequest: (data) =>
    api("/reports/requests", {
      method: "POST",
      body: data,
    }),
};

export const adminReportsApi = {
  getRequests: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.role && params.role !== "all") qs.set("role", params.role);
    const query = qs.toString();
    return api(`/admin/report-requests${query ? `?${query}` : ""}`);
  },
  generate: (requestId, adminNotes = "") =>
    api(`/admin/report-requests/${encodeURIComponent(requestId)}/generate`, {
      method: "POST",
      body: { adminNotes },
    }),
  updateStatus: (requestId, status, adminNotes = "") =>
    api(`/admin/report-requests/${encodeURIComponent(requestId)}`, {
      method: "PATCH",
      body: { status, adminNotes },
    }),
};

export const messagesApi = {
  getThreads: () => api("/messages/threads"),
  startThread: (listingId, initialMessage = "") =>
    api("/messages/threads/start", {
      method: "POST",
      body: { listingId: Number(listingId), ...(initialMessage ? { initialMessage } : {}) },
    }),
  sendMessage: (conversationId, body) =>
    api(`/messages/threads/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      body: { body },
    }),
  markRead: (conversationId) =>
    api(`/messages/threads/${encodeURIComponent(conversationId)}/read`, {
      method: "PATCH",
    }),
};

export const notificationsApi = {
  getAll: () => api("/notifications"),
  markRead: (id) =>
    api(`/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
    }),
  markAllRead: () =>
    api("/notifications/read-all", {
      method: "PATCH",
    }),
};

export const reviewsApi = {
  getMyStays: () => api("/reviews/stays"),
  createStay: (payload) =>
    api("/reviews/stays", {
      method: "POST",
      body: payload,
    }),
  updateStay: (stayId, payload) =>
    api(`/reviews/stays/${encodeURIComponent(stayId)}`, {
      method: "PATCH",
      body: payload,
    }),
  submitReview: ({ stayId, rating, comment }) =>
    api("/reviews", {
      method: "POST",
      body: { stayId: Number(stayId), rating: Number(rating), comment },
    }),
  getUserReviews: (userId, direction = "") => {
    const qs = direction ? `?direction=${encodeURIComponent(direction)}` : "";
    return api(`/reviews/user/${encodeURIComponent(userId)}${qs}`);
  },
};
