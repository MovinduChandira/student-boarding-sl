/* Links used by the public (before sign-in) pages.
   Three are new: /find-boardings, /all-listings and /boarding/:id. Add them in main.jsx. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  search: "/find-boardings",
  allListings: "/all-listings",
  details: (id) => `/boarding/${id}`,
  about: "/about", // public details page
};
