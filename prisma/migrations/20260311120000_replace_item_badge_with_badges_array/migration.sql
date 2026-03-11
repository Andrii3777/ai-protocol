ALTER TABLE "Item"
ADD COLUMN "badges" "Badge"[] NOT NULL DEFAULT ARRAY[]::"Badge"[];

UPDATE "Item"
SET "badges" = ARRAY["badge"]
WHERE "badge" IS NOT NULL;

ALTER TABLE "Item"
DROP COLUMN "badge";
