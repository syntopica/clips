INSERT INTO unavailable VALUES (?,?,?,?,?)
ON CONFLICT(url) DO UPDATE SET
    http_status = excluded.http_status,
    last_tried = excluded.last_tried,
    recovered_from = COALESCE(excluded.recovered_from, recovered_from)