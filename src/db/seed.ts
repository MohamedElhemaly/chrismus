import { ensureDbReady, client } from "./index";

async function main() {
  await ensureDbReady();
  console.log("Database schema initialized and seeded successfully.");
  client.close();
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
