-- Add owner relation to projects
ALTER TABLE "projects" ADD COLUMN "ownerId" TEXT;

-- Assign legacy projects to the first existing user when possible.
UPDATE "projects"
SET "ownerId" = (SELECT "id" FROM "User" LIMIT 1)
WHERE EXISTS (SELECT 1 FROM "User");

-- Projects without an owner cannot satisfy the ownership invariant.
DELETE FROM "projects" WHERE "ownerId" IS NULL;

ALTER TABLE "projects" ALTER COLUMN "ownerId" SET NOT NULL;

ALTER TABLE "projects"
  ADD CONSTRAINT "projects_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
