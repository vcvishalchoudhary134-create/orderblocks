import { scrypt, timingSafeEqual } from "node:crypto";

// Checks a password against a hash from before Supabase Auth ("salt:hash", scrypt). Only used once per old account.
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return timingSafeEqual(await derive(password, salt), Buffer.from(hash, "hex"));
}
