// Creates an admin account, or promotes an existing one and resets its password.
// Reads ADMIN_EMAIL and ADMIN_PASSWORD (and the Supabase keys) from .env.
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

const { ADMIN_EMAIL, ADMIN_PASSWORD: password, NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret, SUPABASE_DB_URL: dbUrl } = process.env;
const email = ADMIN_EMAIL?.toLowerCase();
if (!email?.includes("@") || !password || password.length < 8) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (8 or more characters) in .env first.");
  process.exit(1);
}
if (!url || !secret || !dbUrl) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_DB_URL in .env first.");
  process.exit(1);
}
const sql = postgres(dbUrl, { ssl: "require", max: 1, prepare: false });
const admin = createClient(url, secret, { auth: { persistSession: false } }).auth.admin;

const [existing] = await sql`SELECT id FROM auth.users WHERE lower(email) = ${email}`;
const { error } = existing
  ? await admin.updateUserById(existing.id, { password, email_confirm: true, ban_duration: "none" })
  : await admin.createUser({ email, password, email_confirm: true, user_metadata: { name: "Admin" } });
if (error) {
  console.error(error.message);
  process.exit(1);
}
// The sign-up trigger has created or linked the row in users.
await sql`UPDATE users SET role = 'admin', blocked = 0, legacy_password = NULL WHERE email = ${email}`;
await sql.end();
console.log(`${email} is now an admin.`);
