import type { Server } from 'socket.io';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { chatMessages } from '../db/schema.js';
import { verifyChatSignature } from './auth.js';
import { banWallet, isBanned } from './moderation.js';

export function attachChatServer(io: Server) {
  io.on('connection', (socket) => {
    socket.on('join_token', async ({ tokenAddress }: { tokenAddress: string }) => {
      if (/^0x[a-fA-F0-9]{40}$/.test(tokenAddress)) await socket.join(`token:${tokenAddress.toLowerCase()}`);
    });

    socket.on('chat_message', async (payload, ack) => {
      try {
        const { tokenAddress, sender, message, nonce, signature } = payload ?? {};
        if (!/^0x[a-fA-F0-9]{40}$/.test(tokenAddress) || !/^0x[a-fA-F0-9]{40}$/.test(sender) || typeof message !== 'string' || !signature || !nonce) throw new Error('Invalid chat payload');
        if (await isBanned(tokenAddress, sender)) throw new Error('Wallet is banned from this token chat');
        const valid = await verifyChatSignature({ tokenAddress, sender, message, nonce, signature });
        if (!valid) throw new Error('Invalid chat signature');
        const [row] = await db.insert(chatMessages).values({ tokenAddress: tokenAddress.toLowerCase(), sender: sender.toLowerCase(), message: message.slice(0, 500), signature }).returning();
        io.to(`token:${tokenAddress.toLowerCase()}`).emit('chat_message', row);
        ack?.({ ok: true, message: row });
      } catch (error) { ack?.({ ok: false, error: error instanceof Error ? error.message : 'Chat failed' }); }
    });

    socket.on('ban_wallet', async (payload, ack) => {
      try { await banWallet(payload); ack?.({ ok: true }); }
      catch (error) { ack?.({ ok: false, error: error instanceof Error ? error.message : 'Ban failed' }); }
    });

    socket.on('delete_message', async ({ id }, ack) => {
      try {
        const [row] = await db.update(chatMessages).set({ deleted: true }).where(eq(chatMessages.id, Number(id))).returning();
        if (row) io.to(`token:${row.tokenAddress}`).emit('delete_message', { id: row.id });
        ack?.({ ok: true });
      } catch (error) { ack?.({ ok: false, error: error instanceof Error ? error.message : 'Delete failed' }); }
    });
  });
}
