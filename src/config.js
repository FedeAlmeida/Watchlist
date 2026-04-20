// Base URL del backend. En web (Railway) queda vacío (mismo origen).
// Para Android, se inyecta VITE_API_URL en tiempo de build.
export const API_BASE = import.meta.env.VITE_API_URL || '';
