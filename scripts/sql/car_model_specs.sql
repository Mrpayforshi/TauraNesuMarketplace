-- car_model_specs: typical specs per catalogue model, used by the compare feature.
-- DRAFT. Nothing has been run. Every row is inserted with verified = false.
-- Figures are typical/approximate for the model family (not per variant or year) and must be
-- checked against manufacturer sheets, then flipped to verified = true by you.
-- NULL means "not applicable or not sure"; the compare UI hides a row if either car has NULL.

create table if not exists public.car_model_specs (
  id              uuid primary key default gen_random_uuid(),
  model_id        uuid not null unique references public.car_models(id) on delete cascade,
  seats           smallint check (seats between 2 and 70),
  doors           smallint check (doors between 2 and 6),
  boot_litres     integer  check (boot_litres > 0),
  fuel_economy_kml numeric(4,1) check (fuel_economy_kml > 0),   -- kilometres per litre
  engine_cc       integer  check (engine_cc > 0),
  drivetrain      text     check (drivetrain in ('fwd','rwd','awd','4wd')),
  towing_kg       integer  check (towing_kg >= 0),
  verified        boolean  not null default false,
  source_note     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.car_model_specs enable row level security;

-- same pattern as car_makes / car_models: anyone can read, only service_role can write
create policy "Anyone can read car model specs"
  on public.car_model_specs for select using (true);

create policy "Admins can manage car model specs"
  on public.car_model_specs for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- ---- first batch: the 35 models currently in car_models (all unverified) ----
with v(make, model, seats, doors, boot_litres, fuel_economy_kml, engine_cc, drivetrain, towing_kg) as (
  values
  ('Audi','A3',                5,5, 380,15.0,1395,'fwd',1500),
  ('Audi','A4',                5,4, 480,14.0,1984,'fwd',null),
  ('Audi','Q5',                5,5, 550,11.0,1984,'awd',2400),
  ('Audi','Q7',                5,5, 770, 9.0,2995,'awd',3500),
  ('BMW','3 Series',           5,4, 480,14.0,1998,'rwd',null),
  ('BMW','5 Series',           5,4, 530,13.0,1998,'rwd',null),
  ('BMW','X3',                 5,5, 550,11.0,1998,'awd',2000),
  ('BMW','X5',                 5,5, 650, 9.0,2993,'awd',3500),
  ('Isuzu','D-Max',            5,4,null,10.0,2999,'4wd',3500),
  ('Land Rover','Defender',    5,5, 857, 9.0,1999,'awd',3500),
  ('Land Rover','Discovery',   7,5,null, 8.0,2993,'awd',3500),
  ('Land Rover','Range Rover', 5,5, 818, 7.0,2996,'awd',3500),
  ('Land Rover','Range Rover Evoque',5,5,591,11.0,1997,'awd',2000),
  ('Land Rover','Range Rover Sport', 5,5,647, 8.0,2996,'awd',3500),
  ('Land Rover','Range Rover Velar', 5,5,558, 9.0,1997,'awd',2400),
  ('Mercedes-Benz','C-Class',  5,4, 455,14.0,1991,'rwd',null),
  ('Mercedes-Benz','C43',      5,4, 455,10.0,2996,'awd',null),
  ('Mercedes-Benz','E-Class',  5,4, 540,13.0,1991,'rwd',null),
  ('Mercedes-Benz','GLC',      5,5, 550,12.0,1991,'awd',2400),
  ('Mercedes-Benz','GLE',      5,5, 630, 9.0,2925,'awd',3500),
  ('Mercedes-Benz','S-Class',  5,4, 550,10.0,2999,'rwd',null),
  ('Mercedes-Benz','V-Class',  7,5,null,10.0,1950,'rwd',2500),
  ('Toyota','Corolla',         5,4, 470,15.0,1798,'fwd',null),
  ('Toyota','Fielder',         5,5,null,16.0,1496,'fwd',null),
  ('Toyota','Fortuner',        7,5,null,10.0,2755,'4wd',3000),
  ('Toyota','Hilux',           5,4,null,10.0,2393,'4wd',3500),
  ('Toyota','Land Cruiser',    7,5,null, 8.0,3346,'4wd',3500),
  ('Toyota','Land Cruiser Prado',7,5,null,10.0,2755,'4wd',3000),
  ('Toyota','Quantum',        15,4,null, 8.0,2755,'rwd',null),
  ('Toyota','RAV4',            5,5, 580,13.0,1987,'fwd',1500),
  ('Toyota','Vitz',            5,5,null,18.0,1298,'fwd',null),
  ('Toyota','Wish',            7,5,null,13.0,1798,'fwd',null),
  ('Volkswagen','Golf',        5,5, 380,15.0,1395,'fwd',null),
  ('Volkswagen','Polo',        5,5, 351,16.0, 999,'fwd',null),
  ('Volkswagen','Tiguan',      5,5, 615,13.0,1395,'fwd',2000)
)
insert into public.car_model_specs
  (model_id, seats, doors, boot_litres, fuel_economy_kml, engine_cc, drivetrain, towing_kg, verified, source_note)
select md.id, v.seats, v.doors, v.boot_litres, v.fuel_economy_kml, v.engine_cc, v.drivetrain, v.towing_kg,
       false, 'Draft typical figures, to be checked against manufacturer data'
from v
join public.car_makes mk on mk.name = v.make
join public.car_models md on md.make_id = mk.id and md.name = v.model
on conflict (model_id) do nothing;
