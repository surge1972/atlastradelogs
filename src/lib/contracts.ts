/**
 * Surge AI Trade Smart Contract Integration
 * Non-custodial trade execution via SurgeLiquidityPool
 */

// Pool contract ABI — only the functions we need
const POOL_ABI = [
  'function swapExactInput(address tokenIn, uint256 amountIn, uint256 minAmountOut) external payable returns (uint256)',
  'function feeRate() external view returns (uint256)',
  'function reserveNative() external view returns (uint256)',
  'function reserveToken() external view returns (uint256)',
  'function token() external view returns (address)',
  'function treasury() external view returns (address)',
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)',
  'function symbol() external view returns (string)',
];

// Treasury: 0xD79fbe8ACcf32A25224085eA78D25E8105322113 (Trust Wallet)
// Fee: 0.5% per trade, collected on-chain by the contract

// Contract addresses — pool address will be set after deployment
const CONTRACTS = {
  // Base chain (chainId: 8453)
  base: {
    pool: '0x0000000000000000000000000000000000000000', // SET AFTER DEPLOYMENT
    treasury: '0xD79fbe8ACcf32A25224085eA78D25E8105322113',
    chainId: 8453,
    rpcUrl: 'https://mainnet.base.org',
    explorer: 'https://basescan.org',
    name: 'Base',
  },
  // Base Sepolia testnet (chainId: 84532)
  baseSepolia: {
    pool: '0x0000000000000000000000000000000000000000', // SET AFTER TESTNET DEPLOYMENT
    treasury: '0xD79fbe8ACcf32A25224085eA78D25E8105322113',
    chainId: 84532,
    rpcUrl: 'https://sepolia.base.org',
    explorer: 'https://sepolia.basescan.org',
    name: 'Base Sepolia',
  },
  // Ethereum (chainId: 1) — for reference
  ethereum: {
    pool: '0x0000000000000000000000000000000000000000',
    treasury: '0xD79fbe8ACcf32A25224085eA78D25E8105322113',
    chainId: 1,
    rpcUrl: 'https://eth.llamarpc.com',
    explorer: 'https://etherscan.io',
    name: 'Ethereum',
  },
} as const;

type ChainKey = keyof typeof CONTRACTS;

// Get ethers from window.ethereum (MetaMask)
async function getProvider() {
  const ethereum = (window as unknown as { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
  if (!ethereum) throw new Error('No wallet found. Install MetaMask.');

  // Dynamic import ethers from bundled dependency
  const { ethers } = await import('ethers');
  return new ethers.BrowserProvider(ethereum as never);
}

async function getSigner() {
  const provider = await getProvider();
  return provider.getSigner();
}

function getEthereum(): { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } | undefined {
  return (window as unknown as { ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
}

// Check if user is on the right chain, switch if needed
export async function ensureChain(chain: ChainKey = 'base'): Promise<void> {
  const ethereum = getEthereum();
  if (!ethereum) throw new Error('No wallet found');

  const config = CONTRACTS[chain];
  const currentChainId = parseInt(await ethereum.request({ method: 'eth_chainId' }) as string, 16);

  if (currentChainId !== config.chainId) {
    try {
      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x' + config.chainId.toString(16) }],
      });
    } catch (err: unknown) {
      const error = err as { code?: number };
      // Chain not added — add it
      if (error.code === 4902 && chain === 'base') {
        await ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x2105',
            chainName: 'Base',
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://mainnet.base.org'],
            blockExplorerUrls: ['https://basescan.org'],
          }],
        });
      } else {
        throw new Error(`Please switch to ${config.name} in your wallet`);
      }
    }
  }
}

// Get quote for a swap (how much output for given input)
export async function getSwapQuote(
  chain: ChainKey,
  tokenIn: string, // address(0) for native ETH
  amountIn: string, // in human-readable units (e.g., "0.1" for 0.1 ETH)
): Promise<{ amountOut: string; fee: string; feeRate: number; priceImpact: number }> {
  const { ethers } = await import('ethers');
  const provider = await getProvider();
  const config = CONTRACTS[chain];

  if (config.pool === '0x0000000000000000000000000000000000000000') {
    // Contract not deployed yet — return estimated quote
    const amountInNum = parseFloat(amountIn);
    const fee = amountInNum * 0.005; // 0.5%
    return {
      amountOut: (amountInNum - fee).toFixed(6),
      fee: fee.toFixed(6),
      feeRate: 0.5,
      priceImpact: 0.1,
    };
  }

  const pool = new ethers.Contract(config.pool, POOL_ABI, provider);
  const feeRate = Number(await pool.feeRate());
  const reserveNative = await pool.reserveNative();
  const reserveToken = await pool.reserveToken();

  const amountInWei = ethers.parseEther(amountIn);
  const fee = (amountInWei * BigInt(feeRate)) / BigInt(10000);
  const amountInAfterFee = amountInWei - fee;

  // Constant product formula: amountOut = (amountInAfterFee * reserveOut) / (reserveIn + amountInAfterFee)
  const isNativeToToken = tokenIn === '0x0000000000000000000000000000000000000000';
  const reserveIn = isNativeToToken ? reserveNative : reserveToken;
  const reserveOut = isNativeToToken ? reserveToken : reserveNative;

  const amountOut = (amountInAfterFee * reserveOut) / (reserveIn + amountInAfterFee);
  const priceImpact = Number(amountInAfterFee * BigInt(10000) / reserveIn) / 100;

  return {
    amountOut: ethers.formatEther(amountOut),
    fee: ethers.formatEther(fee),
    feeRate: feeRate / 100,
    priceImpact,
  };
}

// Execute a swap via MetaMask
export async function executeSwap(
  chain: ChainKey,
  tokenIn: string,
  amountIn: string,
  minAmountOut: string,
  slippagePct: number = 3,
): Promise<{ txHash: string; explorerUrl: string }> {
  const { ethers } = await import('ethers');

  await ensureChain(chain);

  const config = CONTRACTS[chain];
  if (config.pool === '0x0000000000000000000000000000000000000000') {
    throw new Error('Contract not deployed yet. Coming soon on mainnet.');
  }

  const signer = await getSigner();
  const pool = new ethers.Contract(config.pool, POOL_ABI, signer);

  const amountInWei = ethers.parseEther(amountIn);
  const minOutWei = ethers.parseEther(minAmountOut);
  // Apply slippage tolerance
  const minOutWithSlippage = minOutWei * BigInt(100 - Math.floor(slippagePct)) / BigInt(100);

  const isNativeToToken = tokenIn === '0x0000000000000000000000000000000000000000';

  let tx;
  if (isNativeToToken) {
    // Swap native ETH for token — send ETH as msg.value
    tx = await pool.swapExactInput(
      '0x0000000000000000000000000000000000000000',
      amountInWei,
      minOutWithSlippage,
      { value: amountInWei }
    );
  } else {
    // Swap token for native — need to approve first
    const tokenContract = new ethers.Contract(tokenIn, ERC20_ABI, signer);
    const currentAllowance = await tokenContract.allowance(await signer.getAddress(), config.pool);

    if (currentAllowance < amountInWei) {
      // Approve the pool to spend tokens
      const approveTx = await tokenContract.approve(config.pool, amountInWei);
      await approveTx.wait();
    }

    tx = await pool.swapExactInput(tokenIn, amountInWei, minOutWithSlippage);
  }

  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    explorerUrl: `${config.explorer}/tx/${receipt.hash}`,
  };
}

// Get user's native balance
export async function getNativeBalance(): Promise<string> {
  const { ethers } = await import('ethers');
  const provider = await getProvider();
  const signer = await provider.getSigner();
  const balance = await provider.getBalance(await signer.getAddress());
  return ethers.formatEther(balance);
}

// Get user's token balance
export async function getTokenBalance(tokenAddress: string): Promise<{ balance: string; symbol: string; decimals: number }> {
  const { ethers } = await import('ethers');
  const provider = await getProvider();
  const signer = await provider.getSigner();
  const token = new ethers.Contract(tokenAddress, ERC20_ABI, provider);

  const [balance, symbol, decimals] = await Promise.all([
    token.balanceOf(await signer.getAddress()),
    token.symbol(),
    token.decimals(),
  ]);

  return {
    balance: ethers.formatUnits(balance, decimals),
    symbol,
    decimals: Number(decimals),
  };
}

export { CONTRACTS, type ChainKey };
