import axios from 'axios';

const backendUrl = import.meta.env.VITE_API_URL || 'https://aura-luxe-backend.onrender.com';

const API = axios.create({
  baseURL: `${backendUrl.replace(/\/+$/, '')}/api`,
});

export default API;
