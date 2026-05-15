// API base URL — defaults to same-origin proxy path.
// Override via VITE_API_BASE in production if backend is on a different origin.
// Example: VITE_API_BASE=https://api.example.com
export const API_BASE = import.meta.env.VITE_API_BASE || '/api'
