export interface WalletState {
  connected: boolean
  address: string | null
  provider: 'metamask' | 'phantom' | null
  chainId: string | null
}

const STORAGE_KEY = 'surgeos_wallet'

const defaultState: WalletState = {
  connected: false,
  address: null,
  provider: null,
  chainId: null,
}

export async function connectMetaMask(): Promise<WalletState> {
  try {
    const ethereum = (window as any).ethereum
    if (!ethereum) {
      throw new Error('MetaMask not detected. Please install MetaMask.')
    }

    const accounts: string[] = await ethereum.request({
      method: 'eth_requestAccounts',
    })

    if (!accounts || accounts.length === 0) {
      throw new Error('No accounts returned from MetaMask.')
    }

    const chainId: string = await ethereum.request({
      method: 'eth_chainId',
    })

    const state: WalletState = {
      connected: true,
      address: accounts[0],
      provider: 'metamask',
      chainId,
    }

    saveWallet(state)
    return state
  } catch (err: any) {
    console.error('MetaMask connection failed:', err?.message || err)
    return { ...defaultState }
  }
}

export async function connectPhantom(): Promise<WalletState> {
  try {
    const solana = (window as any).solana
    if (!solana?.isPhantom) {
      throw new Error('Phantom wallet not detected. Please install Phantom.')
    }

    const response = await solana.connect()
    const address = response.publicKey.toString()

    const state: WalletState = {
      connected: true,
      address,
      provider: 'phantom',
      chainId: 'solana-mainnet',
    }

    saveWallet(state)
    return state
  } catch (err: any) {
    console.error('Phantom connection failed:', err?.message || err)
    return { ...defaultState }
  }
}

export function disconnectWallet(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // localStorage may be unavailable
  }
}

export function getSavedWallet(): WalletState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WalletState
    if (parsed && parsed.connected && parsed.address) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function saveWallet(state: WalletState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // localStorage may be unavailable
  }
}

export function shortenAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr || ''
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}
