import { recoverMessageAddress } from 'viem';

export function chatMessage(input: { tokenAddress: string; message: string; nonce: string }) {
  return `CafeFun Chat\nToken: ${input.tokenAddress}\nMessage: ${input.message}\nNonce: ${input.nonce}`;
}

export async function verifyChatSignature(input: { sender: string; tokenAddress: string; message: string; nonce: string; signature: string }) {
  const recovered = await recoverMessageAddress({ message: chatMessage(input), signature: input.signature as `0x${string}` });
  return recovered.toLowerCase() === input.sender.toLowerCase();
}
