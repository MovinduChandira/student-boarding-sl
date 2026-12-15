/* Links used by the public (before sign-in) pages.
   Two are new: /find-boardings and /boarding/:id. Add them in main.jsx. */
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  search: "/find-boardings",
  details: (id) => `/boarding/${id}`,
  about: "/about", // public details page
};
