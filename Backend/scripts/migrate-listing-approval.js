import pool, { withTransaction } from "../src/db.js";

try {
  await withTransaction((client) =>
    client.query(
      `ALTER TABLE listing_approval
         ADD COLUMN IF NOT EXISTS checks jsonb NOT NULL DEFAULT '{}'::jsonb`
    )
  );
  console.log("Listing approval schema is up to date.");
} catch (err) {
  console.error("Could not migrate listing approval schema:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
