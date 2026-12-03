const BASE = process.env.BASE_URL || "http://localhost:3000";

let passed = 0;
let failed = 0;

function check(name, condition, extra = "") {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

async function request(path, { method = "GET", cookie, body, headers = {} } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });

  const setCookie = response.headers.getSetCookie?.() ?? [];
  const session = setCookie
    .map((value) => value.split(";")[0])
    .find((value) => value.startsWith("lg_session="));

  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }

  return { status: response.status, text, json, session, location: response.headers.get("location") };
}

async function login(username, password) {
  const result = await request("/api/auth/login", {
    method: "POST",
    body: { username, password },
  });
  return { ...result, cookie: result.session };
}

async function main() {
  console.log(`\nLicenseGuard smoke test · ${BASE}\n`);

  const home = await request("/");
  check(
    "Home page redirects to login",
    home.status === 307 && home.location?.includes("/login")
  );

  const guarded = await request("/dashboard");
  check(
    "Unauthenticated dashboard redirects to login",
    guarded.status === 307 && guarded.location?.includes("/login")
  );

  const admin = await login("admin", "admin");
  check("Admin login succeeds", admin.status === 200 && admin.json?.role === "admin");
  check("Admin receives session cookie", Boolean(admin.cookie));

  const invalidRenewal = await request(
    "/api/certificates/00000000-0000-0000-0000-000000000000/renew",
    {
      method: "POST",
      cookie: admin.cookie,
      body: { startsAt: "invalid-date", expiresAt: "invalid-date" },
    }
  );
  check("Certificate renewal rejects invalid dates", invalidRenewal.status === 400);

  const badLogin = await login("admin", "wrong-password");
  check("Wrong password is rejected", badLogin.status === 401);

  const dashboard = await request("/dashboard", { cookie: admin.cookie });
  check(
    "Dashboard renders for admin",
    dashboard.status === 200 && dashboard.text.includes("Welcome back")
  );

  const adminPage = await request("/admin", { cookie: admin.cookie });
  check(
    "Admin console renders",
    adminPage.status === 200 && adminPage.text.includes("Team members")
  );

  const licensesPage = await request("/licenses", { cookie: admin.cookie });
  check(
    "Licenses page renders",
    licensesPage.status === 200 && licensesPage.text.includes("Add license")
  );

  const list = await request("/api/licenses", { cookie: admin.cookie });
  check(
    "License list API returns seeded licenses",
    list.status === 200 && Array.isArray(list.json?.licenses) && list.json.licenses.length >= 11
  );

  const created = await request("/api/licenses", {
    method: "POST",
    cookie: admin.cookie,
    body: {
      productName: "Smoke Test License",
      vendor: "Test Vendor",
      seats: 3,
      cost: 99.5,
      currency: "USD",
      purchasedAt: "2026-01-01",
      expiresAt: "2026-12-20",
      notes: "Created by smoke test",
    },
  });
  const licenseId = created.json?.license?.id;
  check("Create license", created.status === 201 && Boolean(licenseId));

  const patched = await request(`/api/licenses/${licenseId}`, {
    method: "PATCH",
    cookie: admin.cookie,
    body: { productName: "Smoke Test License (edited)", expiresAt: "2026-12-21" },
  });
  check(
    "Update license",
    patched.status === 200 && patched.json?.license?.productName === "Smoke Test License (edited)"
  );

  const invalid = await request("/api/licenses", {
    method: "POST",
    cookie: admin.cookie,
    body: { productName: "", expiresAt: "not-a-date" },
  });
  check("Invalid license payload is rejected", invalid.status === 400);

  const user = await login("demo", "Demo123!");
  check("Member login succeeds", user.status === 200 && user.json?.role === "user");

  const forbiddenAdmin = await request("/admin", { cookie: user.cookie });
  check(
    "Member is redirected away from admin console",
    forbiddenAdmin.status === 307 && forbiddenAdmin.location?.includes("/dashboard")
  );

  const missingRole = await request("/api/admin/users", {
    method: "POST",
    cookie: admin.cookie,
    body: {
      name: "Missing Role",
      username: `no-role-${Date.now()}`,
      email: `no-role-${Date.now()}@example.com`,
      password: "SmokePass123!",
    },
  });
  check("Member creation requires an explicit role", missingRole.status === 400);

  const memberList = await request("/api/licenses", { cookie: user.cookie });
  check(
    "Member sees only their own licenses",
    memberList.status === 200 &&
      Array.isArray(memberList.json?.licenses) &&
      memberList.json.licenses.length > 0 &&
      memberList.json.licenses.every(
        (license) => license.userId === user.json?.id
      )
  );

  const foreignDelete = await request(`/api/licenses/${licenseId}`, {
    method: "DELETE",
    cookie: user.cookie,
  });
  check("Member cannot delete another user's license", foreignDelete.status === 403);

  const selfCreated = await request("/api/licenses", {
    method: "POST",
    cookie: user.cookie,
    body: {
      productName: "Member Smoke License",
      expiresAt: "2027-01-01",
      userId: "00000000-0000-0000-0000-000000000000",
    },
  });
  check(
    "Member license is always assigned to themselves",
    selfCreated.status === 201 &&
      selfCreated.json?.license?.userId === user.json?.id
  );
  const memberLicenseId = selfCreated.json?.license?.id;

  if (memberLicenseId) {
    await request(`/api/licenses/${memberLicenseId}`, {
      method: "DELETE",
      cookie: user.cookie,
    });
  }

  const newUser = await request("/api/admin/users", {
    method: "POST",
    cookie: admin.cookie,
    body: {
      name: "Smoke Tester",
      username: `smoke-${Date.now()}`,
      email: `smoke-${Date.now()}@example.com`,
      password: "SmokePass123!",
      role: "user",
    },
  });
  const newUserId = newUser.json?.user?.id;
  check("Admin can create a member", newUser.status === 201 && Boolean(newUserId));

  if (newUserId) {
    const promoted = await request(`/api/admin/users/${newUserId}`, {
      method: "PATCH",
      cookie: admin.cookie,
      body: { role: "admin" },
    });
    check("Admin can promote a member", promoted.status === 200);

    const demoted = await request(`/api/admin/users/${newUserId}`, {
      method: "PATCH",
      cookie: admin.cookie,
      body: { role: "user" },
    });
    check("Admin can demote a member", demoted.status === 200);

    const deletedUser = await request(`/api/admin/users/${newUserId}`, {
      method: "DELETE",
      cookie: admin.cookie,
    });
    check("Admin can delete a member", deletedUser.status === 200);
  }

  const selfDemote = await request(`/api/admin/users/${admin.json?.id ?? ""}`, {
    method: "PATCH",
    cookie: admin.cookie,
    body: { role: "user" },
  });
  check("Admin cannot demote themselves", selfDemote.status === 400);

  const memberAdminAttempt = await request("/api/admin/users", {
    method: "POST",
    cookie: user.cookie,
    body: { name: "Nope", email: "nope@example.com", password: "Password123!" },
  });
  check("Member cannot create users", memberAdminAttempt.status === 403);

  const settings = await request("/api/admin/settings", {
    method: "PATCH",
    cookie: admin.cookie,
    body: { notifyDaysBefore: 30, telegramDefaultChatId: "" },
  });
  check("Admin can save notification settings", settings.status === 200);

  const runCheck = await request("/api/admin/run-check", {
    method: "POST",
    cookie: admin.cookie,
  });
  check(
    "Expiry check runs and reports a summary",
    runCheck.status === 200 && typeof runCheck.json?.result?.checked === "number"
  );
  if (runCheck.json?.result) {
    const result = runCheck.json.result;
    console.log(
      `      checked=${result.checked} notified=${result.notified} skipped=${result.skipped} failed=${result.failed}`
    );
  }

  const cronUnauthorized = await request("/api/cron/check");
  check("Cron endpoint rejects missing secret", cronUnauthorized.status === 401);

  const cronAuthorized = await request("/api/cron/check", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  check("Cron endpoint accepts the secret", cronAuthorized.status === 200);

  const testTelegram = await request("/api/admin/telegram-test", {
    method: "POST",
    cookie: admin.cookie,
    body: {},
  });
  check(
    "Telegram test fails cleanly when no bot is configured",
    testTelegram.status === 400 && Boolean(testTelegram.json?.error)
  );

  if (licenseId) {
    const deleted = await request(`/api/licenses/${licenseId}`, {
      method: "DELETE",
      cookie: admin.cookie,
    });
    check("Delete license", deleted.status === 200);
  }

  const loggedOut = await request("/api/auth/logout", {
    method: "POST",
    cookie: admin.cookie,
  });
  check("Logout succeeds", loggedOut.status === 200);

  console.log(`\n${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
