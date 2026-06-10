/**
 * Auth token management for Surge AI Trade wallet integration.
 * Stores JWT token and wallet address in localStorage.
 */

const TOKEN_KEY = 'dexstreet_token'
const ADDRESS_KEY = 'dexstreet_address'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ADDRESS_KEY)
}

export function getAddress(): string | null {
  return localStorage.getItem(ADDRESS_KEY)
}

export function setAddress(address: string): void {
  localStorage.setItem(ADDRESS_KEY, address)
}

export function isLoggedIn(): boolean {
  const token = getToken()
  if (!token) return false
  // Check if JWT is expired by decoding the payload
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false
    const payload = JSON.parse(atob(parts[1]))
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      clearToken()
      return false
    }
    return true
  } catch {
    return false
  }
}

export function logout(): void {
  clearToken()
  window.dispatchEvent(new Event('dexstreet-logout'))
}
