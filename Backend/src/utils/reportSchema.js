let ensured = false;

export const REPORT_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS report_request (
    request_id SERIAL PRIMARY KEY,
    requester_id INTEGER NOT NULL REFERENCES user_account(user_id),
    requester_role CHARACTER VARYING(20) NOT NULL,
    report_type CHARACTER VARYING(80) NOT NULL,
    period_months INTEGER NOT NULL DEFAULT 6,
    notes TEXT,
    status CHARACTER VARYING(20) NOT NULL DEFAULT 'pending',
    reviewed_by INTEGER REFERENCES admin(admin_id),
    admin_notes TEXT,
    generated_payload JSONB,
    generated_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now()
  );
`;

export async function ensureReportSchema(executor) {
  if (ensured) return;
  await executor.query(REPORT_SCHEMA_SQL);
  ensured = true;
}
