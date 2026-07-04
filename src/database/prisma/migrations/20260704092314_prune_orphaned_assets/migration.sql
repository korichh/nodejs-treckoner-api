DELETE FROM "assets"
WHERE NOT EXISTS (
    SELECT 1 FROM "trades" WHERE "trades"."asset_id" = "assets"."id"
);