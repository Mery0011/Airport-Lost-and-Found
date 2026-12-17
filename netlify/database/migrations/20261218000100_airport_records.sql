CREATE TABLE found_items (
  id text PRIMARY KEY,
  item text NOT NULL,
  place text NOT NULL,
  note text NOT NULL
);
CREATE INDEX found_items_item_idx ON found_items (item);

CREATE TABLE lost_reports (
  reference text PRIMARY KEY,
  description text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  last_seen text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'New'
);
