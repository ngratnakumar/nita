-- Seed script to create a bootstrap administrator account
-- Adjust column names to match your final Laravel migration before running.
-- Usage (PostgreSQL):
--   psql -d nitadb -f sql/seed_admin.sql

-- Temporary compatibility table for pilots and verification
-- Remove once the real Laravel migrations create the users table.
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    username TEXT,
    role TEXT NOT NULL DEFAULT 'user',
    status TEXT NOT NULL DEFAULT 'pending',
    password_hash TEXT NOT NULL,
    validity_date TIMESTAMP WITH TIME ZONE,
    profile_details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'nita_app'
    ) THEN
        CREATE ROLE nita_app LOGIN PASSWORD 'strong-temp-pass';
    END IF;
END $$;

ALTER TABLE users OWNER TO nita_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO nita_app;
GRANT USAGE, SELECT, UPDATE ON SEQUENCE users_id_seq TO nita_app;

INSERT INTO users (
    email,
    username,
    role,
    status,
    password_hash,
    validity_date,
    profile_details,
    created_at,
    updated_at
)
VALUES (
    'ncrasys@ncra.tifr.res.in',
    'nita-admin',
    'admin',
    'approved',
    '$2b$10$sPdCcPSnZZjblps1/CVmUOg9bn/KuxlM3CL4YV8i.ONfKbj5rikQq',
    NOW() + INTERVAL '6 months',
    jsonb_build_object('displayName', 'NITA System Administrator'),
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE
SET
    username = EXCLUDED.username,
    role = EXCLUDED.role,
    status = EXCLUDED.status,
    password_hash = EXCLUDED.password_hash,
    validity_date = EXCLUDED.validity_date,
    profile_details = EXCLUDED.profile_details,
    updated_at = NOW();

-- Temporary password: Ncra.123$
-- Rotate immediately after first login.
