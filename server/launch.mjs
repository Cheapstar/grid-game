import { spawn } from "node:child_process";

// Only forward the server's public settings and referee path. The room never needs the issuer's keys.
const env = { ...process.env };
for (const name of [
  "CLOCK_ADMIN_KEY",
  "CLOCK_MINT_KEY",
  "CLOCK_HOST_KEY",
  "CLOCK_GUEST_KEY",
  "CLOCK_PAYER_KEY",
])
  delete env[name];
const child = spawn(
  "cargo",
  ["run", "--locked", "-j", "1", "-p", "clock-room"],
  { env, stdio: "inherit" },
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
