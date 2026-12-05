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
const seedDemoData = process.env.SEED_DEMO_DATA === "true";

if (seedDemoData && process.env.NODE_ENV === "production") {
  throw new Error("SEED_DEMO_DATA cannot be enabled in production.");
}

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
      username text not null,
      email text not null unique,
      name text not null,
      password_hash text not null,
      role text not null default 'user',
      page_permissions jsonb not null default '["dashboard","certificates","add_certificate","reports"]'::jsonb,
      telegram_chat_id text,
      session_version integer not null default 0,
      created_at timestamptz not null default now()
    )
  `;
  await sql`alter table users drop constraint if exists users_role_check`;
  await sql`alter table users add column if not exists username text`;
  await sql`
    alter table users
    add column if not exists page_permissions jsonb not null
    default '["dashboard","certificates","add_certificate","reports"]'::jsonb
  `;
  await sql`
    alter table users alter column page_permissions
    set default '["dashboard","certificates","add_certificate","reports"]'::jsonb
  `;
  await sql`
    update users
    set page_permissions = case
      when page_permissions - 'settings' = '[]'::jsonb
        then '["dashboard","certificates","add_certificate","reports"]'::jsonb
      else page_permissions - 'settings'
    end
    where jsonb_typeof(page_permissions) = 'array'
      and page_permissions ? 'settings'
  `;
  await sql`
    update users
    set username = left(
      coalesce(
        nullif(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9._-]', '', 'g'), ''),
        'user-' || substr(replace(id::text, '-', ''), 1, 8)
      ),
      32
    )
    where username is null or btrim(username) = ''
  `;
  await sql`
    with ranked as (
      select
        id,
        row_number() over (
          partition by lower(username)
          order by
            (lower(email) = 'admin@licenseguard.app') desc,
            (role = 'admin') desc,
            created_at asc,
            id asc
        ) as duplicate_rank
      from users
    )
    update users u
    set username = left(u.username, 23) || '-' || substr(replace(u.id::text, '-', ''), 1, 8)
    from ranked r
    where r.id = u.id and r.duplicate_rank > 1
  `;
  await sql`alter table users alter column username set not null`;
  await sql`
    create unique index if not exists idx_users_username_lower
    on users (lower(username))
  `;
  await sql`
    update users
    set name = 'Asmelash Haile'
    where username = 'admin' and name = 'Alex Morgan'
  `;
  await sql`
    alter table users
    add column if not exists session_version integer not null default 0
  `;

  await sql`
    create table if not exists password_reset_requests (
      id uuid primary key default gen_random_uuid(),
      email_hash text not null,
      user_id uuid references users(id) on delete cascade,
      code_hash text,
      attempts integer not null default 0,
      expires_at timestamptz,
      used_at timestamptz,
      created_at timestamptz not null default now()
    )
  `;
  await sql`
    create index if not exists idx_password_reset_email_created
    on password_reset_requests (email_hash, created_at desc)
  `;
  await sql`
    create index if not exists idx_password_reset_user_created
    on password_reset_requests (user_id, created_at desc)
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
    create table if not exists certificates (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references users(id) on delete cascade,
      certificate_name text not null,
      issuer text not null,
      certificate_type text not null default 'SSL/TLS',
      serial_number text,
      starts_at date,
      expires_at date not null,
      notes text,
      status text not null default 'active' check (status in ('active', 'archived')),
      last_notified_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;
  await sql`create index if not exists idx_certificates_user on certificates (user_id)`;
  await sql`create index if not exists idx_certificates_expires on certificates (expires_at)`;
  await sql`create index if not exists idx_certificates_status on certificates (status)`;

  await sql`
    create table if not exists notifications (
      id uuid primary key default gen_random_uuid(),
      license_id uuid references licenses(id) on delete cascade,
      certificate_id uuid references certificates(id) on delete cascade,
      channel text not null default 'telegram',
      status text not null,
      message text,
      error text,
      created_at timestamptz not null default now()
    )
  `;
  await sql`
    alter table notifications
    add column if not exists certificate_id uuid references certificates(id) on delete cascade
  `;
  await sql`create index if not exists idx_notifications_created on notifications (created_at desc)`;

  await sql`
    create table if not exists app_settings (
      key text primary key,
      value text not null,
      updated_at timestamptz not null default now()
    )
  `;
  await sql`
    create table if not exists app_roles (
      id text primary key,
      name text not null,
      page_permissions jsonb not null
        default '["dashboard","certificates","add_certificate","reports"]'::jsonb,
      is_admin boolean not null default false,
      is_system boolean not null default false,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;
  await sql`
    create unique index if not exists idx_app_roles_name_lower
    on app_roles (lower(name))
  `;
  await sql`
    insert into app_roles (id, name, page_permissions, is_admin, is_system)
    values
      (
        'admin',
        'Admin',
        coalesce(
          (select value::jsonb from app_settings where key = 'role_page_permissions_admin'),
          '["dashboard","certificates","add_certificate","reports"]'::jsonb
        ),
        true,
        true
      ),
      (
        'user',
        'Member',
        coalesce(
          (select value::jsonb from app_settings where key = 'role_page_permissions_user'),
          '["dashboard","certificates","add_certificate","reports"]'::jsonb
        ),
        false,
        true
      )
    on conflict (id) do nothing
  `;
  await sql`
    do $$
    begin
      if not exists (
        select 1
        from pg_constraint
        where conname = 'users_role_fkey'
          and conrelid = 'users'::regclass
      ) then
        alter table users
        add constraint users_role_fkey
        foreign key (role) references app_roles(id) on delete restrict;
      end if;
    end;
    $$
  `;

  let adminId;
  let demoId;
  let priyaId;

  if (seedDemoData) {
    console.log("→ Seeding local demo users...");

    const adminHash = await bcrypt.hash("admin", 10);
    const demoHash = await bcrypt.hash("Demo123!", 10);
    const priyaHash = await bcrypt.hash("User1234!", 10);

    await sql`
      insert into users (username, email, name, password_hash, role)
      values ('admin', 'admin@licenseguard.app', 'Asmelash Haile', ${adminHash}, 'admin')
      on conflict (email) do update
      set username = excluded.username,
          password_hash = excluded.password_hash,
          role = excluded.role
    `;
    await sql`
      insert into users (username, email, name, password_hash, role)
      values ('demo', 'demo@licenseguard.app', 'Jordan Lee', ${demoHash}, 'user')
      on conflict (email) do nothing
    `;
    await sql`
      insert into users (username, email, name, password_hash, role)
      values ('priya', 'priya@acme.io', 'Priya Shah', ${priyaHash}, 'user')
      on conflict (email) do nothing
    `;

    const users = await sql`select id, email from users`;
    const byEmail = Object.fromEntries(users.map((user) => [user.email, user.id]));
    adminId = byEmail["admin@licenseguard.app"];
    demoId = byEmail["demo@licenseguard.app"];
    priyaId = byEmail["priya@acme.io"];
  } else {
    const name = process.env.INITIAL_ADMIN_NAME?.trim();
    const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const configuredUsername = process.env.INITIAL_ADMIN_USERNAME?.trim();
    const username = configuredUsername?.toLowerCase() || "admin";
    const password = process.env.INITIAL_ADMIN_PASSWORD;

    if (name || email || configuredUsername || password) {
      if (!name || !email || !password || password.length < 12) {
        throw new Error(
          "Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and an INITIAL_ADMIN_PASSWORD of at least 12 characters together."
        );
      }
      if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
        throw new Error(
          "INITIAL_ADMIN_USERNAME must be 3-32 letters, numbers, dots, underscores or hyphens."
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const admins = await sql`
        insert into users (username, email, name, password_hash, role)
        values (${username}, ${email}, ${name}, ${passwordHash}, 'admin')
        on conflict (email) do update
        set username = excluded.username,
            name = excluded.name,
            password_hash = excluded.password_hash,
            role = 'admin'
        returning id
      `;
      adminId = admins[0].id;
      console.log(`→ Created or updated initial admin: ${email}`);
    } else {
      const admins = await sql`
        select id from users where role = 'admin' order by created_at limit 1
      `;
      if (!admins[0]) {
        throw new Error(
          "Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and an INITIAL_ADMIN_PASSWORD of at least 12 characters to create the first admin."
        );
      }
      adminId = admins[0].id;
      console.log("→ Existing admin retained; no bootstrap account was changed.");
    }
  }

  if (seedDemoData) {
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

    const certificateCount =
      await sql`select count(*)::int as count from certificates`;
    if (certificateCount[0].count === 0) {
      const demoCertificates = [
        [demoId, "SSL Certificate — acme.example", "Let's Encrypt", "SSL/TLS", "ACME-2026-001", addDays(-60), addDays(30)],
        [demoId, "API Gateway Certificate", "DigiCert", "SSL/TLS", "DG-API-7721", addDays(-180), addDays(75)],
        [demoId, "Company Code Signing", "GlobalSign", "Code Signing", "GS-CS-1048", addDays(-200), addDays(-4)],
        [priyaId, "Mail Security Certificate", "Sectigo", "S/MIME", "SEC-MAIL-4482", addDays(-90), addDays(120)],
      ];

      for (const [userId, name, issuer, type, serial, startsAt, expiresAt] of demoCertificates) {
        await sql`
          insert into certificates (
            user_id, certificate_name, issuer, certificate_type, serial_number, starts_at, expires_at
          )
          values (${userId}, ${name}, ${issuer}, ${type}, ${serial}, ${startsAt}, ${expiresAt})
        `;
      }
      console.log("→ Seeded local demo certificates.");
    }
  }

  await sql`
    insert into app_settings (key, value)
    values ('notify_days_before', '30')
    on conflict (key) do nothing
  `;

  const counts = await sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from licenses) as licenses,
      (select count(*)::int from certificates) as certificates
  `;

  console.log("");
  console.log("✅ Database ready.");
  console.log(
    `   Users: ${counts[0].users} · Certificates: ${counts[0].certificates}`
  );
  console.log("");
  if (seedDemoData) {
    console.log("   Local demo admin: admin / admin");
  }
}

main().catch((error) => {
  console.error("Database initialisation failed:", error);
  process.exit(1);
});
