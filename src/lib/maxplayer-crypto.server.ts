import { createCipheriv, createHash, randomBytes } from 'node:crypto';

export function encryptMaxPlayerToken(value: string) {
  const secret = process.env['MAXPLAYER_TOKEN_ENCRYPTION_SECRET'];
  if (!secret) throw new Error('A proteção do token MaxPlayer ainda não está configurada.');
  const key = createHash('sha256').update(secret).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}