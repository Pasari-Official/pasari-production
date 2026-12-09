import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { grants } from "../lib/rbac.ts";

test("role_permissions in the foundation migration match lib/rbac.ts exactly", () => {
  const sql = readFileSync("migrations/20261208000100_foundation.sql", "utf8");
  const inSql = [...sql.matchAll(/\('([a-z_]+)', '([a-z_:]+)'\)/g)].map((m) => `${m[1]}|${m[2]}`).sort();
  const inTs = Object.entries(grants).flatMap(([r, ps]) => ps.map((p) => `${r}|${p}`)).sort();
  assert.deepEqual(inSql, inTs, "regenerate with: node --experimental-strip-types scripts/gen-role-permissions.mjs");
});

test("every permission a server action requires exists in the matrix", () => {
  const actions = readFileSync("app/admin/actions.ts", "utf8");
  const used = new Set([...actions.matchAll(/guarded\("([a-z]+:[a-z]+)"/g)].map((m) => m[1]));
  const known = new Set(Object.values(grants).flat());
  for (const p of used) assert.ok(known.has(p), `unknown permission ${p}`);
  assert.ok(used.size >= 5);
});
