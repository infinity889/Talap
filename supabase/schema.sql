CREATE TABLE IF NOT EXISTS modules (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  hours integer NOT NULL DEFAULT 0,
  learning_outcomes text NOT NULL DEFAULT '',
  year_label text NOT NULL DEFAULT '2024-2025'
);

CREATE TABLE IF NOT EXISTS vacancies (
  id serial PRIMARY KEY,
  company_name text NOT NULL,
  title text NOT NULL,
  source text NOT NULL,
  url text NOT NULL,
  requirements_text text NOT NULL DEFAULT '',
  is_duplicate_of integer REFERENCES vacancies(id) ON DELETE SET NULL,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mentor_reviews (
  id serial PRIMARY KEY,
  company_name text NOT NULL,
  student_role text NOT NULL,
  review_text text NOT NULL,
  is_demo boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS skills (
  id serial PRIMARY KEY,
  canonical_name text NOT NULL UNIQUE,
  synonyms_list text[] NOT NULL DEFAULT '{}',
  covered_module_id integer REFERENCES modules(id) ON DELETE SET NULL,
  coverage_status text NOT NULL CHECK (coverage_status IN ('missing', 'partial', 'covered'))
);

CREATE TABLE IF NOT EXISTS skill_evidence (
  id serial PRIMARY KEY,
  skill_id integer NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('vacancy', 'mentor_review')),
  source_id integer NOT NULL,
  excerpt text NOT NULL
);

CREATE TABLE IF NOT EXISTS module_proposals (
  id serial PRIMARY KEY,
  skill_id integer NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  module_id integer NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  current_state text NOT NULL,
  proposed_addition text NOT NULL,
  added_hours integer NOT NULL DEFAULT 0,
  assessment_task text NOT NULL,
  evaluation_criteria text NOT NULL
);
