-- One more kind of stage and one more kind of information, for whatever the named kinds do not
-- cover. Both are additive: no row changes, and code that does not know them keeps working.
ALTER TYPE "FieldCategory" ADD VALUE IF NOT EXISTS 'other_information';
ALTER TYPE "StepCategory" ADD VALUE IF NOT EXISTS 'other_stage';
