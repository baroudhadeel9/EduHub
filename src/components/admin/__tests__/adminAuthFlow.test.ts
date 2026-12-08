import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAdminLoginRedirectUrl,
  checkAdminLoginAutoRedirect,
  isAdminLoginPath,
  resolveSafeAdminRedirectTarget,
  verifyAdminGuardSession,
  type AdminStoredSession,
} from "../adminAuthFlow";

test("unauthenticated user on protected admin route redirects to /admin/login and login stays put", async () => {
  let cleared = false;
  let fetchCalled = false;

  const guardResult = await verifyAdminGuardSession({
    pathname: "/admin/members",
    getSession: () => null,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async () => {
      fetchCalled = true;
      return { ok: true, json: async () => ({}) };
    },
  });

  assert.equal(guardResult.status, "redirect");
  assert.equal(guardResult.shouldRender, false);
  assert.equal(guardResult.reason, "unauthenticated");
  assert.equal(guardResult.redirectTo, "/admin/login?redirect=%2Fadmin%2Fmembers");
  assert.equal(cleared, false);
  assert.equal(fetchCalled, false);

  const loginDecision = await checkAdminLoginAutoRedirect({
    rawRedirect: "/admin/members",
    reasonParam: null,
    getSession: () => null,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async () => {
      fetchCalled = true;
      return { ok: true, json: async () => ({}) };
    },
  });

  assert.deepEqual(loginDecision, { action: "stay", clearedSession: false });
  assert.equal(fetchCalled, false);
});

test("authenticated valid admin authorizes guard and auto-redirects safely from /admin/login", async () => {
  const validSession: AdminStoredSession = {
    token: "valid-admin-token-123",
    admin: { role: "admin" },
  };

  let cleared = false;
  const guardResult = await verifyAdminGuardSession({
    pathname: "/admin/bookings",
    getSession: () => validSession,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async (_url, init) => {
      assert.equal(init?.headers?.Authorization, "Bearer valid-admin-token-123");
      return { ok: true, json: async () => ({ user: { role: "admin" } }) };
    },
  });

  assert.deepEqual(guardResult, {
    status: "authorized",
    shouldRender: true,
    redirectTo: null,
  });
  assert.equal(cleared, false);

  const loginDecision = await checkAdminLoginAutoRedirect({
    rawRedirect: "/admin/bookings",
    reasonParam: null,
    getSession: () => validSession,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async () => ({ ok: true, json: async () => ({ user: { role: "admin" } }) }),
  });

  assert.deepEqual(loginDecision, {
    action: "redirect",
    target: "/admin/bookings",
  });
  assert.equal(cleared, false);
});

test("authenticated non-admin (local or server role) clears session and does not loop", async () => {
  let currentSession: AdminStoredSession | null = {
    token: "member-token-123",
    admin: { role: "member" },
  };

  const localGuard = await verifyAdminGuardSession({
    pathname: "/admin/members",
    getSession: () => currentSession,
    clearSession: () => {
      currentSession = null;
    },
    fetchFn: async () => {
      throw new Error("should not call fetch for local non-admin role");
    },
  });

  assert.equal(localGuard.status, "redirect");
  assert.equal(localGuard.clearedSession, true);
  assert.equal(localGuard.reason, "non_admin");
  assert.equal(currentSession, null);

  // Even if localStorage role was tampered to "admin" while backend identifies "member"
  let tamperedSession: AdminStoredSession | null = {
    token: "member-token-tampered",
    admin: { role: "admin" },
  };

  const serverGuard = await verifyAdminGuardSession({
    pathname: "/admin/members",
    getSession: () => tamperedSession,
    clearSession: () => {
      tamperedSession = null;
    },
    fetchFn: async () => ({ ok: true, json: async () => ({ user: { role: "member" } }) }),
  });

  assert.equal(serverGuard.status, "redirect");
  assert.equal(serverGuard.clearedSession, true);
  assert.equal(serverGuard.reason, "non_admin");
  assert.equal(tamperedSession, null);

  const loginAfterGuard = await checkAdminLoginAutoRedirect({
    rawRedirect: "/admin/members",
    reasonParam: null,
    getSession: () => tamperedSession,
    clearSession: () => {},
    fetchFn: async () => ({ ok: true, json: async () => ({ user: { role: "member" } }) }),
  });
  assert.deepEqual(loginAfterGuard, { action: "stay", clearedSession: false });
});

test("expired/invalid session or placeholder token clears storage and prevents login->admin bounce", async () => {
  // 1) Server returns 401 on /auth/me
  let expiredSession: AdminStoredSession | null = {
    token: "expired-admin-token",
    admin: { role: "admin" },
  };

  const guardExpired = await verifyAdminGuardSession({
    pathname: "/admin/overview",
    getSession: () => expiredSession,
    clearSession: () => {
      expiredSession = null;
    },
    fetchFn: async () => ({ ok: false, json: async () => ({ message: "Unauthenticated." }) }),
  });

  assert.equal(guardExpired.status, "redirect");
  assert.equal(guardExpired.clearedSession, true);
  assert.equal(guardExpired.reason, "expired_or_unauthorized");
  assert.equal(expiredSession, null);

  // Direct visit to /admin/login with expired session clears it cleanly instead of bouncing to /admin/overview
  let staleOnLogin: AdminStoredSession | null = {
    token: "expired-admin-token",
    admin: { role: "admin" },
  };
  const directLoginDecision = await checkAdminLoginAutoRedirect({
    rawRedirect: "/admin/overview",
    reasonParam: null,
    getSession: () => staleOnLogin,
    clearSession: () => {
      staleOnLogin = null;
    },
    fetchFn: async () => ({ ok: false, json: async () => ({ message: "Unauthenticated." }) }),
  });
  assert.deepEqual(directLoginDecision, { action: "stay", clearedSession: true });
  assert.equal(staleOnLogin, null);

  // 2) Legacy placeholder token "admin-session-active" clears without bouncing
  let placeholderSession: AdminStoredSession | null = {
    token: "admin-session-active",
    admin: { role: "admin" },
  };
  const guardPlaceholder = await verifyAdminGuardSession({
    pathname: "/admin/overview",
    getSession: () => placeholderSession,
    clearSession: () => {
      placeholderSession = null;
    },
    fetchFn: async () => ({ ok: true, json: async () => ({ user: { role: "admin" } }) }),
  });
  assert.equal(guardPlaceholder.status, "redirect");
  assert.equal(guardPlaceholder.clearedSession, true);
  assert.equal(guardPlaceholder.reason, "invalid_token");
  assert.equal(placeholderSession, null);
});

test("network failure fails closed without clearing token and stops at /admin/login without looping", async () => {
  const validLookingSession: AdminStoredSession = {
    token: "valid-token-during-outage",
    admin: { role: "admin" },
  };
  let cleared = false;

  const guardResult = await verifyAdminGuardSession({
    pathname: "/admin/events",
    getSession: () => validLookingSession,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async () => {
      throw new TypeError("Failed to fetch");
    },
  });

  assert.equal(guardResult.status, "redirect");
  assert.equal(guardResult.shouldRender, false);
  assert.equal(guardResult.clearedSession, false);
  assert.equal(guardResult.reason, "network_error");
  assert.equal(
    guardResult.redirectTo,
    "/admin/login?redirect=%2Fadmin%2Fevents&reason=network_error"
  );
  assert.equal(cleared, false);

  // Simulate browser following redirect to /admin/login?...&reason=network_error
  const parsedUrl = new URL("http://localhost:3000" + guardResult.redirectTo);
  const loginDecision = await checkAdminLoginAutoRedirect({
    rawRedirect: parsedUrl.searchParams.get("redirect"),
    reasonParam: parsedUrl.searchParams.get("reason"),
    getSession: () => validLookingSession,
    clearSession: () => {
      cleared = true;
    },
    fetchFn: async () => ({ ok: true, json: async () => ({ user: { role: "admin" } }) }),
  });

  assert.equal(loginDecision.action, "stay");
  assert.equal(loginDecision.clearedSession, false);
  assert.ok(loginDecision.errorMessage);
  assert.equal(cleared, false);
});

test("login path bypass and safe redirect target prevent self-redirect and open-redirect loops", async () => {
  assert.equal(isAdminLoginPath("/admin/login"), true);
  assert.equal(isAdminLoginPath("/admin/login/"), true);

  const loginGuard = await verifyAdminGuardSession({
    pathname: "/admin/login/",
    getSession: () => null,
    clearSession: () => {},
    fetchFn: async () => ({ ok: false, json: async () => ({}) }),
  });
  assert.deepEqual(loginGuard, {
    status: "authorized",
    shouldRender: true,
    redirectTo: null,
  });

  assert.equal(resolveSafeAdminRedirectTarget("/admin/login"), "/admin/overview");
  assert.equal(resolveSafeAdminRedirectTarget("/admin/login?foo=1"), "/admin/overview");
  assert.equal(resolveSafeAdminRedirectTarget("https://evil.example/admin"), "/admin/overview");
  assert.equal(resolveSafeAdminRedirectTarget("//evil.example/admin"), "/admin/overview");
  assert.equal(resolveSafeAdminRedirectTarget("/login"), "/admin/overview");
  assert.equal(resolveSafeAdminRedirectTarget("/admin/members?page=2"), "/admin/members?page=2");
  assert.equal(buildAdminLoginRedirectUrl("/admin/login"), "/admin/login?redirect=%2Fadmin%2Foverview");
});

test("HttpOnly cookie session without localStorage token authorizes via X-Auth-Scope admin", async () => {
  const cookieOnlySession: AdminStoredSession = {
    authenticated: true,
    admin: { role: "admin" },
  };

  const guardResult = await verifyAdminGuardSession({
    pathname: "/admin/overview",
    getSession: () => cookieOnlySession,
    clearSession: () => {},
    fetchFn: async (_url, init) => {
      assert.equal(init?.headers?.["X-Auth-Scope"], "admin");
      assert.equal(init?.headers?.Authorization, undefined);
      return { ok: true, json: async () => ({ user: { role: "admin" } }) };
    },
  });

  assert.deepEqual(guardResult, {
    status: "authorized",
    shouldRender: true,
    redirectTo: null,
  });
});
