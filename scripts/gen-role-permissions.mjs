// Generates the role_permissions INSERT block from lib/rbac.ts (single source of truth).
// Usage: node --experimental-strip-types scripts/gen-role-permissions.mjs
import { grants } from "../lib/rbac.ts";
const rows = Object.entries(grants).flatMap(([role, perms]) => perms.map((p) => `  ('${role}', '${p}')`));
process.stdout.write(`insert into public.role_permissions (role, permission) values\n${rows.join(",\n")}\non conflict do nothing;\n`);
