-- When a record was first finished: a handling sheet or a plane's doors that a person checked, and a flight that a chair went on or was left behind from.
-- The mark stays when somebody changes the sheet, moves the chair to another flight or takes a step back. From then on only an owner can delete the record.
-- Chairs need no mark: only an owner can delete a chair at all.
alter table sheet add column finished_at text;
alter table plane add column finished_at text;
alter table flight add column finished_at text;

create trigger sheet_checked_new after insert on sheet when new.confirmed_at is not null begin
  update sheet set finished_at = new.confirmed_at where id = new.id and finished_at is null;
end;
create trigger sheet_checked after update of confirmed_at on sheet when new.confirmed_at is not null begin
  update sheet set finished_at = new.confirmed_at where id = new.id and finished_at is null;
end;
create trigger plane_checked_new after insert on plane when new.confirmed_at is not null begin
  update plane set finished_at = new.confirmed_at where id = new.id and finished_at is null;
end;
create trigger plane_checked after update of confirmed_at on plane when new.confirmed_at is not null begin
  update plane set finished_at = new.confirmed_at where id = new.id and finished_at is null;
end;
create trigger flight_used after update of state on chair when new.state in ('loaded', 'left', 'unloaded', 'back') begin
  update flight set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.flight_id and finished_at is null;
end;

-- what was finished before today
update sheet set finished_at = confirmed_at where confirmed_at is not null;
update plane set finished_at = confirmed_at where confirmed_at is not null;
update flight set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id in (select flight_id from chair where state in ('loaded', 'left', 'unloaded', 'back') or json_extract(marks, '$.loaded') is not null or json_extract(marks, '$.left') is not null);
