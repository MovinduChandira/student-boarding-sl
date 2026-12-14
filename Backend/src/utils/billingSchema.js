let ensured = false;

export const BILLING_SCHEMA_SQL = `
  ALTER TABLE owner_profile
    ADD COLUMN IF NOT EXISTS selected_plan character varying(30) NOT NULL DEFAULT 'basic',
    ADD COLUMN IF NOT EXISTS auto_renew boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS billing_name character varying(120),
    ADD COLUMN IF NOT EXISTS billing_email character varying(120),
    ADD COLUMN IF NOT EXISTS billing_phone character varying(30),
    ADD COLUMN IF NOT EXISTS billing_address character varying(255),
    ADD COLUMN IF NOT EXISTS billing_city character varying(100),
    ADD COLUMN IF NOT EXISTS card_brand character varying(30),
    ADD COLUMN IF NOT EXISTS card_last4 character varying(4),
    ADD COLUMN IF NOT EXISTS card_expiry character varying(10);

  ALTER TABLE owner_plan
    ADD COLUMN IF NOT EXISTS auto_renew boolean NOT NULL DEFAULT false;
`;

export async function ensureBillingSchema(executor) {
  if (ensured) return;
  await executor.query(BILLING_SCHEMA_SQL);
  ensured = true;
}
