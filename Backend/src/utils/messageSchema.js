let ensured = false;

export async function ensureMessageSchema(executor) {
  if (ensured) return;

  // Merge any duplicate (student_id, owner_id, listing_id) conversations into the earliest conversation_id.
  await executor.query(`
    WITH ranked AS (
      SELECT
        conversation_id,
        FIRST_VALUE(conversation_id) OVER (
          PARTITION BY student_id, owner_id, listing_id
          ORDER BY conversation_id ASC
        ) AS keep_id
      FROM conversation
      WHERE listing_id IS NOT NULL
    ),
    dups AS (
      SELECT conversation_id AS dup_id, keep_id
      FROM ranked
      WHERE conversation_id <> keep_id
    )
    UPDATE message m
    SET conversation_id = d.keep_id
    FROM dups d
    WHERE m.conversation_id = d.dup_id;
  `);

  await executor.query(`
    WITH ranked AS (
      SELECT
        conversation_id,
        FIRST_VALUE(conversation_id) OVER (
          PARTITION BY student_id, owner_id, listing_id
          ORDER BY conversation_id ASC
        ) AS keep_id
      FROM conversation
      WHERE listing_id IS NOT NULL
    ),
    dups AS (
      SELECT conversation_id AS dup_id, keep_id
      FROM ranked
      WHERE conversation_id <> keep_id
    )
    UPDATE notification n
    SET reference_id = d.keep_id
    FROM dups d
    WHERE n.reference_type = 'conversation' AND n.reference_id = d.dup_id;
  `);

  await executor.query(`
    WITH ranked AS (
      SELECT
        conversation_id,
        ROW_NUMBER() OVER (
          PARTITION BY student_id, owner_id, listing_id
          ORDER BY conversation_id ASC
        ) AS rn
      FROM conversation
      WHERE listing_id IS NOT NULL
    )
    DELETE FROM conversation c
    USING ranked r
    WHERE c.conversation_id = r.conversation_id AND r.rn > 1;
  `);

  await executor.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS ux_conversation_student_owner_listing
    ON conversation (student_id, owner_id, listing_id);
  `);

  ensured = true;
}
