// Runs the admin domain tests (CommonJS .cjs) inside an ESM project.
// Compiles lib/*.ts -> .test-build/ as CommonJS, marks that folder as CommonJS,
// runs node:test, then cleans up.
import { execFileSync } from "node:child_process";
import { rmSync, mkdirSync, writeFileSync } from "node:fs";

const out = ".test-build";
const modules = ["lib/pricing.ts", "lib/commerce-workflow.ts", "lib/security-workflow.ts", "lib/rbac.ts", "lib/user-management.ts"];
const tests = ["commerce-workflow", "security-workflow", "rbac", "user-management"].map((n) => `tests/${n}.test.cjs`);

rmSync(out, { recursive: true, force: true });
try {
  execFileSync("npx", ["tsc", ...modules, "--target", "ES2022", "--module", "commonjs", "--outDir", out, "--strict", "--skipLibCheck"], { stdio: "inherit", shell: process.platform === "win32" });
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/package.json`, JSON.stringify({ type: "commonjs" }));
  execFileSync("node", ["--test", ...tests], { stdio: "inherit" });
} finally {
  rmSync(out, { recursive: true, force: true });
}
