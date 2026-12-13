// Applies supabase/schema.sql to the Supabase Postgres database.
// Usage: npm run db:setup   (needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_DB_PASSWORD in .env.local)
import { readFileSync } from "node:fs";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const password = process.env.SUPABASE_DB_PASSWORD || process.env.DB_PASS;
if (!url || !password) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_DB_PASSWORD");
  process.exit(1);
}
const ref = new URL(url).hostname.split(".")[0];
const sql = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");

// Direct host is IPv6-only on many projects; fall back to the shared pooler in common regions.
const regions = ["ap-south-1", "us-east-1", "us-east-2", "us-west-1", "us-west-2", "eu-west-1", "eu-west-2", "eu-west-3", "eu-central-1", "eu-central-2", "eu-north-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2", "ca-central-1", "sa-east-1"];
const candidates = [
  process.env.SUPABASE_DB_URL && { connectionString: process.env.SUPABASE_DB_URL },
  { host: `db.${ref}.supabase.co`, port: 5432, user: "postgres" },
  ...regions.flatMap((r) => [0, 1].map((n) => ({ host: `aws-${n}-${r}.pooler.supabase.com`, port: 5432, user: `postgres.${ref}` }))),
].filter(Boolean);

for (const c of candidates) {
  const client = new pg.Client({ ...c, password, database: "postgres", ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 6000 });
  try {
    await client.connect();
    console.log(`Connected via ${c.host ?? "SUPABASE_DB_URL"}`);
    await client.query(sql);
    const { rows } = await client.query("select id, committed_cents from features order by committed_cents desc");
    console.table(rows);
    await client.end();
    process.exit(0);
  } catch (e) {
    const msg = String(e.message || e);
    console.log(`  ✗ ${c.host ?? "SUPABASE_DB_URL"}: ${msg.slice(0, 90)}`);
    try { await client.end(); } catch {}
    if (/password authentication failed/.test(msg) && !/Tenant|tenant/.test(msg)) process.exit(1);
  }
}
console.error("Could not connect. Set SUPABASE_DB_URL (Supabase → Connect → Session pooler) in .env.local and retry.");
process.exit(1);
