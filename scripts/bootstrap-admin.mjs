#!/usr/bin/env node
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
const email = (process.env.ADMIN_EMAIL || "admin@pasari.id").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "PasariAdmin123!";
const fullName = process.env.ADMIN_NAME || "Super Admin PASARI";

if (!databaseUrl) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}

function hashPassword(pw) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const pool = new Pool({ connectionString: databaseUrl });
try {
  const userId = randomUUID();
  const passwordHash = hashPassword(password);
  await pool.query("INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT DO NOTHING", [userId, email]);
  await pool.query(
    `INSERT INTO public.staff_profiles (user_id, email, full_name, role, status, password_hash)
     VALUES ($1, $2, $3, 'admin', 'active', $4)
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           role = 'admin',
           status = 'active',
           password_hash = EXCLUDED.password_hash`,
    [userId, email, fullName, passwordHash]
  );
  console.log(`Admin staff ready: ${email}`);
} finally {
  await pool.end();
}
