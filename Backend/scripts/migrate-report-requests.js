import pool, { withTransaction } from "../src/db.js";
import { ensureReportSchema } from "../src/utils/reportSchema.js";

try {
  await withTransaction((client) => ensureReportSchema(client));
  console.log("Report request schema is up to date.");
} catch (err) {
  console.error("Could not migrate report request schema:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
