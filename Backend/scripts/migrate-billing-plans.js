import pool, { withTransaction } from "../src/db.js";
import { ensureBillingSchema } from "../src/utils/billingSchema.js";

try {
  await withTransaction((client) => ensureBillingSchema(client));
  console.log("Billing and owner plan schema is up to date.");
} catch (err) {
  console.error("Could not migrate billing schema:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
