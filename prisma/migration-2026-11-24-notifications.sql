-- App migration 2026-11-24: in-app Notification engine + profile picture.
CREATE TABLE IF NOT EXISTS Notification (
    id TEXT PRIMARY KEY,
    profileId TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'task',          -- task | achievement | marketing | system
    title TEXT NOT NULL,
    body TEXT DEFAULT '',
    icon TEXT DEFAULT '🔔',
    readAt TEXT,                                 -- NULL = unread
    createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notification_profile ON Notification(profileId, createdAt);

ALTER TABLE Profile ADD COLUMN profilePic TEXT;   -- downscaled JPEG data URL (~256px)
