-- K11 fix: rc_t15_seitan_01/02 carried double-encoded tags JSON (a JSON string
-- containing a JSON array). Normalizes to a plain JSON array so tag boosts
-- apply in scoring/audit. Non-destructive, 2 seed rows, no user data.
UPDATE Recipe SET tags = '["high_protein","plant_based","iron_rich"]' WHERE id = 'rc_t15_seitan_01';
UPDATE Recipe SET tags = '["high_protein","plant_based"]' WHERE id = 'rc_t15_seitan_02';
