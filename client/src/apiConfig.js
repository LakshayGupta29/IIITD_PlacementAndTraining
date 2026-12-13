// Vite and the bundled web server both forward /api to Spring Boot.
const configured = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
export const API_URL = configured || '/api';
