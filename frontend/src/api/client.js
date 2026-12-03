import axios from 'axios';

// One axios instance for the whole app.
// baseURL is relative, so it works with the Vite proxy in dev and the same-origin Express server in production.
const api = axios.create({ baseURL: '/api' });

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pw_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says the token is invalid, tell AuthContext to log out.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('pw_token')) {
      window.dispatchEvent(new Event('pw:logout'));
    }
    return Promise.reject(err);
  }
);

// Turns any axios error into a readable string for toasts.
export const errorMessage = (err) => err.response?.data?.message || (err.request ? 'Cannot reach the server. Check your connection.' : err.message);

export default api;
