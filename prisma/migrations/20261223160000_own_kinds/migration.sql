-- What somebody means by "Something else", and a length given as a range (owner's decision, 2026-12-23).
-- Additive only: two new types and seven nullable columns. No existing row changes.
-- Unlike the migration before it, the site READS these columns, so it has to be applied before
-- the code that uses it is deployed.

CREATE TYPE "OwnKindIcon" AS ENUM ('icon_pin', 'icon_exam', 'icon_interview', 'icon_work', 'icon_office', 'icon_home', 'icon_health', 'icon_calendar', 'icon_waiting', 'icon_letter', 'icon_phone', 'icon_payment', 'icon_online', 'icon_photo', 'icon_book', 'icon_people');
CREATE TYPE "OwnKindTone" AS ENUM ('tone_brown', 'tone_plum', 'tone_navy', 'tone_olive', 'tone_gold', 'tone_grey');

ALTER TABLE "routes" ADD COLUMN "studyLevelName" TEXT, ADD COLUMN "mechanismName" TEXT;
ALTER TABLE "field_revisions" ADD COLUMN "ownKindName" TEXT;
ALTER TABLE "step_revisions"
  ADD COLUMN "ownKindName" TEXT,
  ADD COLUMN "ownKindIcon" "OwnKindIcon",
  ADD COLUMN "ownKindTone" "OwnKindTone",
  ADD COLUMN "longestDurationDays" INTEGER;
