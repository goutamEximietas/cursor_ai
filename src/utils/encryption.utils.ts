import crypto from 'crypto';
import { envConfiguration } from '../configs/env.config';
const algorithm = 'aes-256-cbc';
const secret = envConfiguration.ENCRYPTION_SECRET ?? 'Goutam';
if (!secret) throw new Error('Missing ENCRYPTION_SECRET in environment');

const key = crypto.scryptSync(secret, 'salt', 32);

export function encrypt(value: any): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);

  const input = JSON.stringify(value);
  let encrypted = cipher.update(input, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return `${iv.toString('hex')}:${encrypted}`;
}

export function decrypt<T = any>(encryptedValue: string): T {
  const [ivHex, encrypted] = encryptedValue.split(':');
  if (!ivHex || !encrypted) throw new Error('Invalid encrypted format');

  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(algorithm, key, iv);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return JSON.parse(decrypted) as T;
}
export function hash(value: string): string {
  return crypto.createHash('sha256').update(value.trim()).digest('hex');
}
