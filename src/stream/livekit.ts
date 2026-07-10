import { AccessToken } from 'livekit-server-sdk';
import { config } from '../config.js';

export async function createLiveKitToken(input: { room: string; identity: string; canPublish?: boolean }) {
  if (!config.LIVEKIT_API_KEY || !config.LIVEKIT_API_SECRET) throw new Error('LiveKit credentials are not configured');
  const token = new AccessToken(config.LIVEKIT_API_KEY, config.LIVEKIT_API_SECRET, { identity: input.identity });
  token.addGrant({ room: input.room, roomJoin: true, canPublish: Boolean(input.canPublish), canSubscribe: true });
  return token.toJwt();
}
