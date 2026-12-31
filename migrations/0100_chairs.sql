-- One row for each workspace: units, the space we want at a door, and the words that go in the passenger's notices.
create table station (
  id text primary key,
  workspace_id text not null unique references organization(id) on delete cascade,
  units text not null default 'in',
  spare integer not null default 20,
  airline text not null default '',
  cro text not null default '',
  claim text not null default '',
  mail integer not null default 1,
  feed_hash text,
  feed_at text,
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index station_feed on station (feed_hash) where feed_hash is not null;

create table plane (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  type_key text,
  tails text not null default '',
  doors text not null default '[]',
  note text not null default '',
  confirmed_by text,
  confirmed_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index plane_workspace on plane (workspace_id, name);

-- The station's own handling sheets, one for each model it has met.
create table sheet (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  code text not null default '',
  data text not null,
  confirmed_by text,
  confirmed_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index sheet_workspace on sheet (workspace_id, name);

create table flight (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  number text not null,
  day text not null,
  origin text not null,
  dest text not null,
  departs text not null default '',
  plane_id text not null references plane(id),
  tail text not null default '',
  swap text,
  off integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, number, day, origin)
);
create index flight_day on flight (workspace_id, day, departs);

create table chair (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  tag text not null,
  flight_id text not null references flight(id),
  booking text not null default '',
  note text not null default '',
  sheet text not null,
  state text not null default 'planned',
  confirm text,
  was text,
  marks text not null default '{}',
  ticks text not null default '[]',
  photos text not null default '[]',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, tag)
);
create index chair_flight on chair (workspace_id, flight_id);
create index chair_made on chair (workspace_id, created_at);

-- What a passenger answers from a link about their own chair.
create table ask (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  chair_id text not null unique references chair(id) on delete cascade,
  answer text,
  answered_at text,
  used_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
