import axios from "axios";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";
export function authRegister(payload){ return axios.post(`${API_BASE}/auth/register`, payload); }
export function authLogin(payload){ return axios.post(`${API_BASE}/auth/login`, payload); }
export function listProjects(token){ return axios.get(`${API_BASE}/projects`, { headers: { Authorization: `Bearer ${token}` } }); }
export function createProject(token, payload){ return axios.post(`${API_BASE}/projects`, payload, { headers: { Authorization: `Bearer ${token}` } }); }
export function listPrompts(token, projectId){ return axios.get(`${API_BASE}/projects/${projectId}/prompts`, { headers: { Authorization: `Bearer ${token}` } }); }
export function createPrompt(token, projectId, payload){ return axios.post(`${API_BASE}/projects/${projectId}/prompts`, payload, { headers: { Authorization: `Bearer ${token}` } }); }
export function chatProject(token, projectId, payload){ return axios.post(`${API_BASE}/projects/${projectId}/chat`, payload, { headers: { Authorization: `Bearer ${token}` } }); }
export function uploadFile(token, projectId, formData){ return axios.post(`${API_BASE}/projects/${projectId}/files`, formData, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }); }
