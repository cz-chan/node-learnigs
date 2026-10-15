CREATE TABLE likes (
    path TEXT NOT NULL,
    visitor_id UUID NOT NULL,
    liked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (path, visitor_id)
);