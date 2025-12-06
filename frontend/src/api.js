// src/api.js
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

// Ambil token dari localStorage
export function getToken() {
  return localStorage.getItem('token');
}

// Ambil role dari localStorage
export function getRole() {
  return localStorage.getItem('role');
}

// Simpan token + role ke localStorage
export function setToken(token, role) {
  localStorage.setItem('token', token);
  if (role) {
    localStorage.setItem('role', role);
  }
}

// Hapus token + role
export function clearToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
}

// Axios instance
export const api = axios.create({
  baseURL: API_BASE,
});

// Inject Authorization header jika ada token
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
