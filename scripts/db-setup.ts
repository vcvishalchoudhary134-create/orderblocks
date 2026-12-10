// Creates the tables in Supabase (supabase/schema.sql) and, the first time, copies the old SQLite data across.
// Run: npm run db-setup. Reads SUPABASE_DB_URL from .env. Safe to run again: it never copies twice.
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import postgres from "postgres";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Set SUPABASE_DB_URL in .env first.");
  process.exit(1);
}
const sql = postgres(url, { ssl: "require", max: 1, prepare: false, onnotice: () => {} });

await sql.unsafe(readFileSync("supabase/schema.sql", "utf8"));
console.log("Tables are ready.");

const oldPath = process.env.DATABASE_PATH ?? "data/app.db";
const [{ n }] = await sql`SELECT COUNT(*)::int n FROM users`;
if (!existsSync(oldPath)) console.log(`No old database at ${oldPath}; nothing to copy.`);
else if (n > 0) console.log("Users already exist in Supabase; the old data was copied before.");
else {
  const old = new DatabaseSync(oldPath, { readOnly: true });
  const rows = (query: string) => old.prepare(query).all() as Record<string, never>[];
  const has = (table: string) => !!old.prepare("SELECT 1 FROM sqlite_master WHERE name = ?").get(table);

  await sql.begin(async (tx) => {
    const copy = async (table: string, list: Record<string, unknown>[]) => {
      for (let i = 0; i < list.length; i += 50) await tx`INSERT INTO ${tx(table)} ${tx(list.slice(i, i + 50) as never)} ON CONFLICT DO NOTHING`;
      console.log(`${table}: ${list.length}`);
    };
    // Passwords stay as their old scrypt hashes until each person signs in once.
    await copy("users", rows("SELECT * FROM users").map((u: Record<string, unknown>) => ({
      id: u.id, email: String(u.email).toLowerCase(), name: u.name, legacy_password: u.password, role: u.role,
      blocked: u.blocked, paid_until: u.paid_until, plus_until: u.plus_until ?? 0, telegram_id: u.telegram_id ?? null,
      onboarding: u.onboarding ?? null, created_at: u.created_at,
    })));
    if (has("payments")) await copy("payments", rows("SELECT * FROM payments"));
    if (has("reviews")) await copy("reviews", rows("SELECT * FROM reviews"));
    if (has("feedback")) await copy("feedback", rows("SELECT * FROM feedback"));
    if (has("watchlist")) await copy("watchlist", rows("SELECT user_id, symbol FROM watchlist ORDER BY rowid"));
    if (has("settings")) await copy("settings", rows("SELECT * FROM settings"));
    if (has("telegram_sent")) await copy("telegram_sent", rows("SELECT * FROM telegram_sent"));
    if (has("candles")) await copy("candles", rows("SELECT * FROM candles"));
    // New rows continue after the copied ids.
    for (const table of ["users", "payments", "feedback"])
      await tx.unsafe(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), GREATEST((SELECT MAX(id) FROM ${table}), 1))`);
  });
  console.log("Old data copied.");
}
await sql.end();
