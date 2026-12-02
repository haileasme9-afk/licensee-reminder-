import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is missing. Run with: node --env-file=.env.local scripts/check-db.mjs");
  process.exit(1);
}

const sql = neon(connectionString);

const tables = await sql`
  select table_name
  from information_schema.tables
  where table_schema = 'public'
  order by table_name
`;

for (const table of tables) {
  const { table_name } = table;
  const rows = await sql.query(`select count(*)::int as count from "${table_name}"`);
  console.log(`${table_name.padEnd(20)} ${rows[0].count}`);
}
