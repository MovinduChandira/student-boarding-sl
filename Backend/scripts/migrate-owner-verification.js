import pool, { withTransaction } from "../src/db.js";

try {
  await withTransaction((client) =>
    client.query(
      `ALTER TABLE account_verification
         ADD COLUMN IF NOT EXISTS checks jsonb NOT NULL DEFAULT '{}'::jsonb,
         ADD COLUMN IF NOT EXISTS created_at timestamp without time zone NOT NULL DEFAULT now()`
    )
  );
  console.log("Owner verification schema is up to date.");
} catch (err) {
  console.error("Could not migrate owner verification schema:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
