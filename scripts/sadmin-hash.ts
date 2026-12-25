import { hashPassword } from "../src/lib/auth";

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.slice(2).find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

const password = getArg("password");
if (!password || password.length < 10) {
  console.error("Usage: npm run sadmin:hash -- --password='your-strong-password' (min 10 chars)");
  process.exit(1);
}

// Print ONLY the hash line; never print the password back or write to disk.
console.log(hashPassword(password));
