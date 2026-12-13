-- CitySphere civic issue table. Run once against your PostgreSQL database.
CREATE TABLE IF NOT EXISTS issues (
    id BIGSERIAL PRIMARY KEY,
    public_id VARCHAR(40) UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    location TEXT,
    status VARCHAR(40) NOT NULL DEFAULT 'Submitted',
    severity VARCHAR(20) NOT NULL DEFAULT 'Medium',
    department VARCHAR(120),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    reporter_id VARCHAR(120),
    reporter_name VARCHAR(160),
    photo_url TEXT,
    confirmations INTEGER NOT NULL DEFAULT 1,
    updates JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_issues_created_at ON issues (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_issues_public_id ON issues (public_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues (status);
