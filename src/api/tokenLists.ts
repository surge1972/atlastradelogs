import { apiGet, apiPost, apiPut, apiDelete } from './client'

export interface TokenList {
  id: number
  name: string
  description: string
  chains: string[]
  item_count: number
  created_at: string
  updated_at: string
}

export interface TokenListItem {
  id: number
  list_id: number
  token_address: string
  token_symbol: string
  chain: string
  added_at: string
}

export interface TokenListDetail extends TokenList {
  items: TokenListItem[]
}

export interface ScanFilters {
  chain: string
  min_volume_24h?: number
  min_liquidity?: number
  max_spread?: number
  min_trades_24h?: number
  min_age_days?: number
}

export interface ScanResult {
  token_address: string
  token_symbol: string
  token_name: string
  chain: string
  volume_24h: number
  liquidity: number
  spread: number
  trades_24h: number
  price_change_24h: number
}

export function createTokenList(body: { name: string; description?: string }) {
  return apiPost('/token-lists', body)
}

export function getTokenLists(): Promise<TokenList[]> {
  return apiGet('/token-lists')
}

export function getTokenList(id: number): Promise<TokenListDetail> {
  return apiGet(`/token-lists/${id}`)
}

export function updateTokenList(id: number, body: { name?: string; description?: string }) {
  return apiPut(`/token-lists/${id}`, body)
}

export function deleteTokenList(id: number) {
  return apiDelete(`/token-lists/${id}`)
}

export function addTokenToList(listId: number, body: { token_address: string; token_symbol: string; chain: string }) {
  return apiPost(`/token-lists/${listId}/tokens`, body)
}

export function removeTokenFromList(listId: number, tokenId: number) {
  return apiDelete(`/token-lists/${listId}/tokens/${tokenId}`)
}

export function scanTokens(filters: ScanFilters): Promise<ScanResult[]> {
  return apiPost('/token-lists/scan', filters)
}
