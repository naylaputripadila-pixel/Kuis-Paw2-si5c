import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'token';

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      throw new ApiError(0, 'Token tidak dapat disimpan di browser ini.');
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      throw new ApiError(0, 'Token tidak dapat dihapus dari browser ini.');
    }
  },
};

let onUnauthorized = () => {};

export function setOnUnauthorized(callback) {
  onUnauthorized = callback;
}

export class ApiError extends Error {
  constructor(status, message, detail) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

const client = axios.create({
  baseURL: BASE,
  headers: { Accept: 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const token = tokenStore.get();
    if (error.response?.status === 401 && token) onUnauthorized();
    return Promise.reject(error);
  }
);

export async function api(path, { method = 'GET', body, signal } = {}) {
  try {
    const response = await client.request({
      url: path,
      method,
      data: body,
      signal,
    });
    return response.status === 204 ? null : response.data;
  } catch (error) {
    if (axios.isCancel(error) || error.name === 'AbortError') throw error;
    if (error.response) {
      const { status, data } = error.response;
      throw new ApiError(
        status,
        data?.message || `Terjadi kesalahan (HTTP ${status})`,
        data?.detail
      );
    }
    if (error.request) {
      throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend berjalan.');
    }
    throw new ApiError(0, error.message || 'Permintaan tidak dapat diproses.');
  }
}

export function qs(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
