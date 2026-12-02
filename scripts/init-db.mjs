import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    "DATABASE_URL is missing. Run with: node --env-file=.env.local scripts/init-db.mjs"
  );
  process.exit(1);
}

const sql = neon(connectionString);

function addDays(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function main() {
  console.log("→ Creating tables...");

  await sql`
    create table if not exists users (
      id uuid primary key default gen_random_uuid(),
      email text not null unique,
      name text not null,
      password_hash text not null,
      role text not null default 'user' check (role in ('admin', 'user')),
      telegram_chat_id text,
      created_at timestamptz not null default now()
    )
  `;

  await sql`
    create table if not exists licenses (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users(id) on delete cascade,
      product_name text not null,
      vendor text,
      license_key text,
      seats integer not null default 1,
      cost numeric(12, 2),
      currency text not null default 'USD',
      purchased_at date,
      expires_at date not null,
      notes text,
      status text not null default 'active' check (status in ('active', 'expired', 'archived')),
      last_notified_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;

  await sql`create index if not exists idx_licenses_user on licenses (user_id)`;
  await sql`create index if not exists idx_licenses_expires on licenses (expires_at)`;
  await sql`create index if not exists idx_licenses_status on licenses (status)`;

  await sql`
    create table if not exists notifications (
      id uuid primary key default gen_random_uuid(),
      license_id uuid references licenses(id) on delete cascade,
      channel text not null default 'telegram',
      status text not null,
      message text,
      error text,
      created_at timestamptz not null default now()
    )
  `;
  await sql`create index if not exists idx_notifications_created on notifications (created_at desc)`;

  await sql`
    create table if not exists app_settings (
      key text primary key,
      value text not null,
      updated_at timestamptz not null default now()
    )
  `;

  console.log("→ Seeding users...");

  const adminHash = await bcrypt.hash("Admin123!", 10);
  const demoHash = await bcrypt.hash("Demo123!", 10);
  const priyaHash = await bcrypt.hash("User1234!", 10);

  await sql`
    insert into users (email, name, password_hash, role)
    values ('admin@licenseguard.app', 'Alex Morgan', ${adminHash}, 'admin')
    on conflict (email) do nothing
  `;
  await sql`
    insert into users (email, name, password_hash, role)
    values ('demo@licenseguard.app', 'Jordan Lee', ${demoHash}, 'user')
    on conflict (email) do nothing
  `;
  await sql`
    insert into users (email, name, password_hash, role)
    values ('priya@acme.io', 'Priya Shah', ${priyaHash}, 'user')
    on conflict (email) do nothing
  `;

  const users = await sql`select id, email from users`;
  const byEmail = Object.fromEntries(users.map((user) => [user.email, user.id]));

  const adminId = byEmail["admin@licenseguard.app"];
  const demoId = byEmail["demo@licenseguard.app"];
  const priyaId = byEmail["priya@acme.io"];

  const existing = await sql`select count(*)::int as count from licenses`;
  if (existing[0].count > 0) {
    console.log(`→ Licenses already exist (${existing[0].count}). Skipping demo licenses.`);
  } else {
    console.log("→ Seeding demo licenses...");

    const demoLicenses = [
      ["Figma Professional", "Figma", "FIG-9F2K-71QD-8842", 8, 1800, addDays(-362), addDays(3), "Design team annual seats"],
      ["Adobe Creative Cloud", "Adobe", "ADB-CC-4471-9023", 12, 7200, addDays(-356), addDays(9), "All apps plan, billed yearly"],
      ["Microsoft 365 Business", "Microsoft", "M365-BIZ-88213-44", 25, 5400, addDays(-347), addDays(18), "Includes Teams + Exchange"],
      ["JetBrains All Products", "JetBrains", "JB-ALL-5521-9930", 6, 2400, addDays(-336), addDays(29), "Dev team pack"],
      ["AWS Business Support", "Amazon Web Services", null, 1, 12000, addDays(-300), addDays(45), "Monthly support plan"],
      ["Slack Pro", "Slack", "SLK-PRO-1109-5522", 30, 3600, addDays(-240), addDays(120), null],
      ["Notion Team", "Notion", "NTN-TEAM-7781", 15, 1200, addDays(-370), addDays(-2), "Renewal overdue — finance follow-up"],
      ["GitHub Enterprise", "GitHub", "GH-ENT-4412-8801", 20, 5000, addDays(-155), addDays(210), null],
    ];

    for (const [name, vendor, key, seats, cost, purchased, expires, notes] of demoLicenses) {
      await sql`
        insert into licenses (user_id, product_name, vendor, license_key, seats, cost, purchased_at, expires_at, notes, status)
        values (${demoId}, ${name}, ${vendor}, ${key}, ${seats}, ${cost}, ${purchased}, ${expires}, ${notes},
          ${expires < addDays(0) ? "expired" : "active"})
      `;
    }

    const priyaLicenses = [
      ["Datadog Pro", "Datadog", "DD-PRO-3391-7712", 10, 9600, addDays(-330), addDays(6), "APM + infrastructure"],
      ["Zoom Workplace", "Zoom", "ZM-WRK-2247-8890", 40, 3200, addDays(-120), addDays(60), null],
    ];

    for (const [name, vendor, key, seats, cost, purchased, expires, notes] of priyaLicenses) {
      await sql`
        insert into licenses (user_id, product_name, vendor, license_key, seats, cost, purchased_at, expires_at, notes, status)
        values (${priyaId}, ${name}, ${vendor}, ${key}, ${seats}, ${cost}, ${purchased}, ${expires}, ${notes}, 'active')
      `;
    }

    await sql`
      insert into licenses (user_id, product_name, vendor, license_key, seats, cost, purchased_at, expires_at, notes, status)
      values (${adminId}, '1Password Business', '1Password', '1P-BIZ-9911-2234', 15, 2700, ${addDays(-320)}, ${addDays(12)}, 'Company-wide password manager', 'active')
    `;
  }

  await sql`
    insert into app_settings (key, value)
    values ('notify_days_before', '30')
    on conflict (key) do nothing
  `;

  const counts = await sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from licenses) as licenses
  `;

  console.log("");
  console.log("✅ Database ready.");
  console.log(`   Users: ${counts[0].users} · Licenses: ${counts[0].licenses}`);
  console.log("");
  console.log("   Admin login:  admin@licenseguard.app / Admin123!");
  console.log("   User login:   demo@licenseguard.app  / Demo123!");
  console.log("   Second user:  priya@acme.io         / User1234!");
}

main().catch((error) => {
  console.error("Database initialisation failed:", error);
  process.exit(1);
});
