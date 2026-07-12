/*
# Add condition column to assets

Adds a `condition` field (excellent/good/fair/poor) to the assets table
to enable the Condition column shown in the Asset Management table view.
Also adds last_service_date and next_service_date for convenience display.

1. Modified Tables
   - `assets`: new column `condition` text (excellent/good/fair/poor)
*/

ALTER TABLE assets
  ADD COLUMN IF NOT EXISTS condition text DEFAULT 'good'
    CHECK (condition IN ('excellent','good','fair','poor'));
