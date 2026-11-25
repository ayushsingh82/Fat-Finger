// Usage: AGENT_PRIVATE_KEY=0x... node scripts/fund-escrow.ts [usdc=2]
// Needs a little Sepolia ETH for gas. Mints test USDC (open mint), approves the Diamond, deposits into escrow.
import { createPublicClient, createWalletClient, http, parseAbi, parseUnits } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';

const USDC = '0xcc194e1a843B658526D0D5C431f670028582Ae17' as const;
const DIAMOND = '0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b' as const;
const RPC = process.env.SEPOLIA_RPC ?? 'https://ethereum-sepolia-rpc.publicnode.com';
const pk = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
if (!pk) throw new Error('set AGENT_PRIVATE_KEY (throwaway testnet key only)');
const amount = parseUnits(process.argv[2] ?? '2', 6);

const abi = parseAbi([
  'function mint(address to, uint256 amount)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address) view returns (uint256)',
  'function depositUSDC(uint256 amount)',
]);
const account = privateKeyToAccount(pk);
const pub = createPublicClient({ chain: sepolia, transport: http(RPC) });
const wallet = createWalletClient({ account, chain: sepolia, transport: http(RPC) });
const wait = (h: `0x${string}`) => pub.waitForTransactionReceipt({ hash: h });

const eth = await pub.getBalance({ address: account.address });
console.log('wallet', account.address, 'ETH', eth);
if (eth === BigInt(0)) throw new Error('no Sepolia ETH for gas; use a public Sepolia faucet first');
const bal = (await pub.readContract({ address: USDC, abi, functionName: 'balanceOf', args: [account.address] })) as bigint;
if (bal < amount) { console.log('minting test USDC'); await wait(await wallet.writeContract({ address: USDC, abi, functionName: 'mint', args: [account.address, amount - bal] })); }
console.log('approving'); await wait(await wallet.writeContract({ address: USDC, abi, functionName: 'approve', args: [DIAMOND, amount] }));
console.log('depositing'); await wait(await wallet.writeContract({ address: DIAMOND, abi, functionName: 'depositUSDC', args: [amount] }));
console.log('done; check balance at GET /v1/ledger/account/' + account.address.toLowerCase());
