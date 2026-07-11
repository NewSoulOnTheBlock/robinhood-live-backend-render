import { createPublicClient, decodeEventLog, defineChain, http, parseAbiItem } from 'viem';
import { config } from '../config.js';
import { allIndexedTokens, insertFeeCollection, insertLiquidityBand, insertTrade, markGraduated, setPoolCreated, upsertTokenCreated } from './handlers.js';

export const launchpadAbi = [
  parseAbiItem('event TokenCreated(address indexed token,address indexed creator,string name,string symbol,string imageURI,string metadataURI,address pool,uint24 feeTier,uint256 deployBlock)'),
  parseAbiItem('event PoolCreated(address indexed token,address indexed pool,uint24 feeTier,uint160 sqrtPriceX96)'),
  parseAbiItem('event LiquidityBandMinted(address indexed token,uint256 indexed positionTokenId,int24 tickLower,int24 tickUpper,uint128 liquidity,uint256 amountTokenUsed,bool graduatedPosition)'),
  parseAbiItem('event Graduated(address indexed token,address indexed pool,uint256 marketCapWei,uint256 positionCount)'),
  parseAbiItem('event FeesCollected(address indexed token,uint256 indexed tokenId,uint256 creatorAmount0,uint256 creatorAmount1,uint256 platformAmount0,uint256 platformAmount1)'),
] as const;

const poolAbi = [
  parseAbiItem('event Swap(address indexed sender,address indexed recipient,int256 amount0,int256 amount1,uint160 sqrtPriceX96,uint128 liquidity,int24 tick)'),
  { type: 'function', name: 'token0', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
  { type: 'function', name: 'token1', stateMutability: 'view', inputs: [], outputs: [{ type: 'address' }] },
] as const;

export const client = createPublicClient({
  chain: defineChain({ id: config.ROBINHOOD_CHAIN_ID, name: 'Robinhood Chain', nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [config.ROBINHOOD_RPC_URL] } } }),
  transport: http(config.ROBINHOOD_RPC_URL),
});

function abs(value: bigint) { return value < 0n ? -value : value; }
function price(nativeAmount: bigint, tokenAmount: bigint) { return tokenAmount === 0n ? '0' : ((nativeAmount * 10n ** 18n) / tokenAmount).toString(); }
function marketCapFromPrice(priceWeiPerToken: string) { return (BigInt(priceWeiPerToken) * 1_000_000_000n).toString(); }

const poolTokenCache = new Map<string, { token0: string; token1: string }>();
async function getPoolTokens(pool: `0x${string}`) {
  const key = pool.toLowerCase();
  const cached = poolTokenCache.get(key);
  if (cached) return cached;
  const [token0, token1] = await Promise.all([
    client.readContract({ address: pool, abi: poolAbi, functionName: 'token0' }),
    client.readContract({ address: pool, abi: poolAbi, functionName: 'token1' }),
  ]);
  const result = { token0: String(token0).toLowerCase(), token1: String(token1).toLowerCase() };
  poolTokenCache.set(key, result);
  return result;
}

export async function indexBlockRange(fromBlock: bigint, toBlock: bigint) {
  let processed = 0;
  const launchpadLogs = await client.getLogs({ address: config.ROBINHOOD_LIVE_LAUNCHPAD as `0x${string}`, fromBlock, toBlock });
  const poolByToken = new Map<string, string>();

  for (const log of launchpadLogs) {
    try {
      const decoded = decodeEventLog({ abi: launchpadAbi, data: log.data, topics: log.topics });
      processed += 1;
      if (decoded.eventName === 'TokenCreated') {
        const args = decoded.args;
        poolByToken.set(args.token.toLowerCase(), args.pool.toLowerCase());
        await upsertTokenCreated({ token: args.token, creator: args.creator, name: args.name, symbol: args.symbol, imageURI: args.imageURI, metadataURI: args.metadataURI, txHash: log.transactionHash!, blockNumber: Number(log.blockNumber), deployBlock: Number(args.deployBlock), pool: args.pool, feeTier: Number(args.feeTier), factory: log.address });
      }
      if (decoded.eventName === 'PoolCreated') {
        const args = decoded.args;
        poolByToken.set(args.token.toLowerCase(), args.pool.toLowerCase());
        await setPoolCreated({ token: args.token, pool: args.pool, feeTier: Number(args.feeTier) });
      }
      if (decoded.eventName === 'LiquidityBandMinted') {
        const args = decoded.args;
        await insertLiquidityBand({ token: args.token, pool: poolByToken.get(args.token.toLowerCase()) ?? null, positionTokenId: args.positionTokenId.toString(), tickLower: Number(args.tickLower), tickUpper: Number(args.tickUpper), liquidity: args.liquidity.toString(), amountTokenUsed: args.amountTokenUsed.toString(), graduatedPosition: Boolean(args.graduatedPosition) });
      }
      if (decoded.eventName === 'FeesCollected') {
        const args = decoded.args;
        await insertFeeCollection({ token: args.token, positionTokenId: args.tokenId.toString(), creatorAmount0: args.creatorAmount0.toString(), creatorAmount1: args.creatorAmount1.toString(), platformAmount0: args.platformAmount0.toString(), platformAmount1: args.platformAmount1.toString(), txHash: log.transactionHash!, blockNumber: Number(log.blockNumber) });
      }
      if (decoded.eventName === 'Graduated') await markGraduated({ token: decoded.args.token, txHash: log.transactionHash!, marketCap: decoded.args.marketCapWei.toString() });
    } catch (error) {
      console.warn('[indexer] skipped launchpad log', log.transactionHash, error instanceof Error ? error.message : error);
    }
  }

  const indexedTokens = await allIndexedTokens();
  const pools = indexedTokens.filter((token) => token.poolAddress).map((token) => ({ token: token.address.toLowerCase(), pool: token.poolAddress!.toLowerCase() }));
  if (pools.length === 0) return { logs: processed, fromBlock: fromBlock.toString(), toBlock: toBlock.toString() };

  const poolLogs = await client.getLogs({ address: pools.map((entry) => entry.pool as `0x${string}`), fromBlock, toBlock });
  const tokenByPool = new Map(pools.map((entry) => [entry.pool, entry.token]));
  for (const log of poolLogs) {
    try {
      const decoded = decodeEventLog({ abi: poolAbi, data: log.data, topics: log.topics });
      if (decoded.eventName !== 'Swap') continue;
      processed += 1;
      const pool = log.address.toLowerCase();
      const token = tokenByPool.get(pool);
      if (!token) continue;
      const tokens = await getPoolTokens(log.address);
      const tokenIs0 = tokens.token0 === token;
      const tokenDelta = tokenIs0 ? decoded.args.amount0 : decoded.args.amount1;
      const nativeDelta = tokenIs0 ? decoded.args.amount1 : decoded.args.amount0;
      const tokenAmount = abs(tokenDelta);
      const ethAmount = abs(nativeDelta);
      const tradePrice = price(ethAmount, tokenAmount);
      await insertTrade({
        token,
        pool,
        type: tokenDelta < 0n ? 'buy' : 'sell',
        trader: decoded.args.recipient,
        tokenAmount: tokenAmount.toString(),
        ethAmount: ethAmount.toString(),
        price: tradePrice,
        marketCap: marketCapFromPrice(tradePrice),
        sqrtPriceX96: decoded.args.sqrtPriceX96.toString(),
        tick: Number(decoded.args.tick),
        liquidity: decoded.args.liquidity.toString(),
        txHash: log.transactionHash!,
        blockNumber: Number(log.blockNumber),
      });
    } catch (error) {
      console.warn('[indexer] skipped pool log', log.transactionHash, error instanceof Error ? error.message : error);
    }
  }

  return { logs: processed, fromBlock: fromBlock.toString(), toBlock: toBlock.toString() };
}
