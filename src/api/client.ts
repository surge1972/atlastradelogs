import { getToken, clearToken } from '../lib/auth'

const API_BASE = '/api';
const AI_BASE = '/api/ai';

export { AI_BASE };

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

async function handleResponse(res: Response) {
  if (res.status === 401) {
    clearToken()
    window.dispatchEvent(new CustomEvent('dexstreet-session-expired'))
  }
  return res.json()
}

export async function apiGet(path: string) {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  return fetch(API_BASE + path, { headers }).then(handleResponse);
}

export async function apiPost(path: string, body: unknown) {
  return fetch(API_BASE + path, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  }).then(handleResponse);
}

export async function apiPut(path: string, body: unknown) {
  return fetch(API_BASE + path, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(body),
  }).then(handleResponse);
}

export async function apiDelete(path: string) {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  return fetch(API_BASE + path, { method: 'DELETE', headers }).then(handleResponse);
}
