-- Migration: add reporting, owner billing/subscription fields, and conversation uniqueness
-- Date: 2026-12-18
-- Baseline: my-schema(1).sql
-- Target structure: updated-schema.sql
--
-- IMPORTANT:
-- 1. Take a database backup before running this migration.
-- 2. Run this against a database created from the original schema.
-- 3. Do NOT run this on the already-updated production database: these changes
--    are already present there.
-- 4. This migration deliberately does not create RLS policies. Review and add
--    policies for report_request according to the application's auth model.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. New report_request table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.report_request (
    request_id integer NOT NULL,
    requester_id integer NOT NULL,
    requester_role character varying(20) NOT NULL,
    report_type character varying(80) NOT NULL,
    period_months integer DEFAULT 6 NOT NULL,
    notes text,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    reviewed_by integer,
    admin_notes text,
    generated_payload jsonb,
    generated_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);

-- Match the sequence/default arrangement in updated-schema.sql.
CREATE SEQUENCE IF NOT EXISTS public.report_request_request_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.report_request_request_id_seq
    OWNED BY public.report_request.request_id;

ALTER TABLE ONLY public.report_request
    ALTER COLUMN request_id
    SET DEFAULT nextval('public.report_request_request_id_seq'::regclass);

-- Ensure the sequence does not generate an ID already in use if this
-- migration is being reconciled against a database with existing requests.
SELECT setval(
    'public.report_request_request_id_seq',
    GREATEST(COALESCE((SELECT MAX(request_id) FROM public.report_request), 0), 1),
    COALESCE((SELECT MAX(request_id) FROM public.report_request), 0) > 0
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'report_request_pkey'
          AND conrelid = 'public.report_request'::regclass
    ) THEN
        ALTER TABLE ONLY public.report_request
            ADD CONSTRAINT report_request_pkey PRIMARY KEY (request_id);
    END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 2. Owner profile: plan, renewal and billing metadata
-- ---------------------------------------------------------------------------

ALTER TABLE public.owner_profile
    ADD COLUMN IF NOT EXISTS selected_plan character varying(30)
        DEFAULT 'basic'::character varying NOT NULL,
    ADD COLUMN IF NOT EXISTS auto_renew boolean
        DEFAULT false NOT NULL,
    ADD COLUMN IF NOT EXISTS billing_name character varying(120),
    ADD COLUMN IF NOT EXISTS billing_email character varying(120),
    ADD COLUMN IF NOT EXISTS billing_phone character varying(30),
    ADD COLUMN IF NOT EXISTS billing_address character varying(255),
    ADD COLUMN IF NOT EXISTS billing_city character varying(100),
    ADD COLUMN IF NOT EXISTS card_brand character varying(30),
    ADD COLUMN IF NOT EXISTS card_last4 character varying(4),
    ADD COLUMN IF NOT EXISTS card_expiry character varying(10);

-- Ensure defaults and NOT NULL requirements are correct if a column existed
-- already but had a different definition.
UPDATE public.owner_profile SET selected_plan = 'basic'
WHERE selected_plan IS NULL;

UPDATE public.owner_profile SET auto_renew = false
WHERE auto_renew IS NULL;

ALTER TABLE public.owner_profile
    ALTER COLUMN selected_plan SET DEFAULT 'basic',
    ALTER COLUMN selected_plan SET NOT NULL,
    ALTER COLUMN auto_renew SET DEFAULT false,
    ALTER COLUMN auto_renew SET NOT NULL;

-- ---------------------------------------------------------------------------
-- 3. Owner plan: automatic renewal flag
-- ---------------------------------------------------------------------------

ALTER TABLE public.owner_plan
    ADD COLUMN IF NOT EXISTS auto_renew boolean
        DEFAULT false NOT NULL;

UPDATE public.owner_plan SET auto_renew = false
WHERE auto_renew IS NULL;

ALTER TABLE public.owner_plan
    ALTER COLUMN auto_renew SET DEFAULT false,
    ALTER COLUMN auto_renew SET NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. Account verification: enforce defaults and NOT NULL
-- ---------------------------------------------------------------------------

UPDATE public.account_verification
SET checks = '{}'::jsonb
WHERE checks IS NULL;

UPDATE public.account_verification
SET created_at = now()
WHERE created_at IS NULL;

ALTER TABLE public.account_verification
    ALTER COLUMN checks SET DEFAULT '{}'::jsonb,
    ALTER COLUMN checks SET NOT NULL,
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN created_at SET NOT NULL;

-- ---------------------------------------------------------------------------
-- 5. Prevent duplicate conversations for the same student/owner/listing
-- ---------------------------------------------------------------------------

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.conversation
        GROUP BY student_id, owner_id, listing_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Cannot create ux_conversation_student_owner_listing: duplicate '
            'student_id/owner_id/listing_id combinations exist in public.conversation. '
            'Review and resolve duplicates, then rerun this migration.';
    END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_conversation_student_owner_listing
    ON public.conversation USING btree
    (student_id, owner_id, listing_id);

COMMIT;

-- ---------------------------------------------------------------------------
-- Post-migration verification queries (run separately after COMMIT)
-- ---------------------------------------------------------------------------
-- SELECT table_name
-- FROM information_schema.tables
-- WHERE table_schema = 'public' AND table_name = 'report_request';
--
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name IN ('owner_profile', 'owner_plan', 'account_verification')
-- ORDER BY table_name, ordinal_position;
--
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND indexname = 'ux_conversation_student_owner_listing';
--
-- RLS CHECK:
-- SELECT relname, relrowsecurity
-- FROM pg_class
-- WHERE relnamespace = 'public'::regnamespace
--   AND relname = 'report_request';
