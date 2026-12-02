import assert from "node:assert/strict";
import test from "node:test";

import { administeredPortfolios, readPortfolioRole } from "./portfolio-role.ts";

test("an owner can administer and appoint maintainers", () => {
  const role = readPortfolioRole({
    role: "owner",
    can_administer: true,
    can_own: true,
    user_id: "user-1",
  });
  assert.equal(role.role, "owner");
  assert.equal(role.canAdminister, true);
  assert.equal(role.canOwn, true);
  assert.equal(role.userId, "user-1");
});

test("a maintainer can administer and cannot appoint", () => {
  const role = readPortfolioRole({
    role: "maintainer",
    can_administer: true,
    can_own: false,
    user_id: "user-2",
  });
  assert.equal(role.role, "maintainer");
  assert.equal(role.canAdminister, true);
  assert.equal(role.canOwn, false);
});

test("install lists only portfolios the caller can administer", async () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    accessToken: "token",
    getItem: () => "token",
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    length: 0,
  } as Storage;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    const member = url.includes("/member-portfolio/");
    return new Response(JSON.stringify({
      role: member ? "member" : "owner",
      can_administer: !member,
      can_own: !member,
      user_id: "user-1",
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  try {
    const result = await administeredPortfolios({
      "member-portfolio": { name: "Shared" },
      "owned-portfolio": { name: "Mine" },
    });
    assert.deepEqual(result, { "owned-portfolio": "Mine" });
  } finally {
    globalThis.fetch = originalFetch;
    globalThis.sessionStorage = originalStorage;
  }
});

test("a member and an unknown payload stay closed", () => {
  assert.equal(readPortfolioRole({ role: "member", can_administer: false, can_own: false }).canAdminister, false);
  assert.equal(readPortfolioRole(null).role, "member");
  assert.equal(readPortfolioRole({ role: "owner", can_administer: false, can_own: false }).canOwn, false);
});
