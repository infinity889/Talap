create table if not exists vacancies (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  title text not null,
  source text not null,
  url text not null unique,
  region text not null default 'Атырауская область',
  requirements text not null default '',
  skills text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists curriculum_modules (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title_ru text not null,
  title_kk text not null,
  specialty_code text not null default '07140900',
  specialty_name text not null default 'Автоматизация и управление (КИПиА)',
  rup_year text not null default '2024-2025',
  hours_total integer not null default 0,
  covered_skills text[] not null default '{}',
  status text not null default 'active',
  updated_at timestamptz not null default now()
);

create table if not exists module_update_proposals (
  id uuid primary key default gen_random_uuid(),
  module_code text not null references curriculum_modules(code) on delete cascade,
  skill_name text not null,
  deficit_rate integer not null default 0,
  proposed_hours integer not null default 12,
  proposal_text text not null,
  status text not null default 'draft',
  created_at timestamptz not null default now()
);
