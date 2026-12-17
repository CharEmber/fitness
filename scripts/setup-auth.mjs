// Creates the app-password hash and a session-signing secret.
//
//   node scripts/setup-auth.mjs                       prompts for a password, prints the two values
//   <password> | node scripts/setup-auth.mjs --stdin --put
//                                                     reads the password from stdin and stores both
//                                                     secrets straight into Cloudflare (nothing printed)
//
// The password itself is never stored anywhere.

import { randomBytes, scrypt } from "node:crypto";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export function hashPassword(password, { N = 16384, r = 8, p = 1 } = {}) {
  const salt = randomBytes(16);
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, 32, { N, r, p, maxmem: 256 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(`scrypt.N=${N},r=${r},p=${p}.${salt.toString("hex")}.${key.toString("hex")}`),
    );
  });
}

function readAllStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (d) => (data += d));
    process.stdin.on("end", () => resolve(data));
  });
}

function askHidden(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      let data = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (d) => (data += d));
      stdin.on("end", () => resolve(data.split(/\r?\n/)[0] ?? ""));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (c === "\u0003") process.exit(130);
        if (c === "\u007f" || c === "\b") {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else {
          value += c;
          process.stdout.write("*");
        }
      }
    };
    stdin.on("data", onData);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const wranglerBin = path.join(root, "node_modules", "wrangler", "bin", "wrangler.js");

  let password;
  if (args.includes("--stdin")) {
    password = (await readAllStdin()).replace(/\r?\n$/, "");
  } else {
    password = await askHidden("Choose the app password (12+ characters): ");
    if (password.length >= 12) {
      const again = await askHidden("Type it again: ");
      if (password !== again) {
        console.error("Those didn't match. Nothing was created.");
        process.exit(1);
      }
    }
  }
  if (password.length < 12) {
    console.error("Too short: use at least 12 characters (a few random words works well). Nothing was created.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const sessionSecret = randomBytes(32).toString("hex");

  if (args.includes("--put")) {
    for (const [name, value] of [
      ["APP_PASSWORD_HASH", hash],
      ["APP_SESSION_SECRET", sessionSecret],
    ]) {
      const result = spawnSync(process.execPath, [wranglerBin, "secret", "put", name], {
        cwd: root,
        input: value,
        encoding: "utf8",
      });
      if (result.status !== 0) {
        console.error(`Could not store ${name}:\n${result.stderr || result.stdout}`);
        process.exit(1);
      }
      console.log(`Stored ${name} in Cloudflare.`);
    }
    console.log("Done. The password itself is not saved anywhere, so remember it.");
  } else {
    console.log("\nAPP_PASSWORD_HASH=" + hash);
    console.log("APP_SESSION_SECRET=" + sessionSecret);
  }
}
