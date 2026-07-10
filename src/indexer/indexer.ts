import { createPublicClient, decodeEventLog, defineChain, http, parseAbiItem } from 'viem';
import { config } from '../config.js';
import { insertTrade, markGraduated, upsertTokenCreated } from './handlers.js';

export const launchpadAbi = [
  parseAbiItem('event TokenCreated(address indexed token,address indexed creator,string name,string symbol,string imageURI,string metadataURI,uint256 curveSupply,uint256 liquiditySupply,uint256 deployBlock)'),
  parseAbiItem('event Buy(address indexed token,address indexed buyer,uint256 nativeIn,uint256 fee,uint256 tokensOut)'),
  parseAbiItem('event Sell(address indexed token,address indexed seller,uint256 tokensIn,uint256 nativeOut,uint256 fee)'),
  parseAbiItem('event Graduated(address indexed token,address indexed pair,uint256 tokenLiquidity,uint256 nativeLiquidity,uint256 liquidityBurned)'),
] as const;

export const client = createPublicClient({
  chain: defineChain({ id: config.ROBINHOOD_CHAIN_ID, name: 'Robinhood Chain', nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [config.ROBINHOOD_RPC_URL] } } }),
  transport: http(config.ROBINHOOD_RPC_URL),
});

function price(ethAmount: bigint, tokenAmount: bigint) {
  return tokenAmount === 0n ? '0' : ((ethAmount * 10n ** 18n) / tokenAmount).toString();
}

export async function indexBlockRange(fromBlock: bigint, toBlock: bigint) {
  const logs = await client.getLogs({ address: config.ROBINHOOD_LIVE_LAUNCHPAD as `0x${string}`, fromBlock, toBlock });
  for (const log of logs) {
    try {
      const decoded = decodeEventLog({ abi: launchpadAbi, data: log.data, topics: log.topics });
      if (decoded.eventName === 'TokenCreated') {
        const args = decoded.args;
        await upsertTokenCreated({ token: args.token, creator: args.creator, name: args.name, symbol: args.symbol, imageURI: args.imageURI, txHash: log.transactionHash!, blockNumber: Number(log.blockNumber), deployBlock: Number(args.deployBlock) });
      }
      if (decoded.eventName === 'Buy') {
        const args = decoded.args;
        await insertTrade({ token: args.token, type: 'buy', trader: args.buyer, tokenAmount: args.tokensOut.toString(), ethAmount: args.nativeIn.toString(), price: price(args.nativeIn, args.tokensOut), txHash: log.transactionHash!, blockNumber: Number(log.blockNumber) });
      }
      if (decoded.eventName === 'Sell') {
        const args = decoded.args;
        await insertTrade({ token: args.token, type: 'sell', trader: args.seller, tokenAmount: args.tokensIn.toString(), ethAmount: args.nativeOut.toString(), price: price(args.nativeOut, args.tokensIn), txHash: log.transactionHash!, blockNumber: Number(log.blockNumber) });
      }
      if (decoded.eventName === 'Graduated') await markGraduated({ token: decoded.args.token, txHash: log.transactionHash! });
    } catch (error) {
      console.warn('[indexer] skipped log', log.transactionHash, error instanceof Error ? error.message : error);
    }
  }
  return { logs: logs.length, fromBlock: fromBlock.toString(), toBlock: toBlock.toString() };
}
