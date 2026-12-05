/**
 * Reset an admin user's password from the command line.
 *
 * Usage (from repo root, with DB env vars loaded):
 *   node --env-file=.env.local scripts/reset-admin-password.mjs <username> <newPassword>
 */

import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import mysql from "mysql2/promise";

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

const [, , username, newPassword] = process.argv;

if (!username || !newPassword || newPassword.length < 8) {
  console.error(
    "Usage: node scripts/reset-admin-password.mjs <username> <newPassword>",
  );
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

const host = process.env.DB_HOST ?? "localhost";
const user = process.env.DB_USER ?? "";
const password = process.env.DB_PASS ?? "";
const database = process.env.DB_NAME ?? "";

if (!user || !database) {
  console.error("Set DB_HOST, DB_USER, DB_PASS, DB_NAME (e.g. via .env.local).");
  process.exit(1);
}

const passwordHash = await hashPassword(newPassword);
const conn = await mysql.createConnection({ host, user, password, database });

try {
  const [result] = await conn.execute(
    "UPDATE admin_users SET password_hash = ?, updated_at = NOW() WHERE username = ?",
    [passwordHash, username.toLowerCase()],
  );
  const affected = result.affectedRows ?? 0;
  if (affected === 0) {
    console.error(`No admin_users row found for username "${username}".`);
    process.exit(1);
  }
  console.log(`Password updated for "${username.toLowerCase()}".`);
} finally {
  await conn.end();
}
