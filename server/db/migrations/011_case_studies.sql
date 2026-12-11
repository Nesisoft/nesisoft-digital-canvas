-- Fuller case studies for client work (/projects/<slug>), every part optional
-- and left off the page when empty:
--
--   client        the client's name (never shown for work under NDA)
--   country       where the client is
--   project_year  when it started or launched, e.g. "2025"
--   services      what we did: ['UI/UX design', 'Mobile app', ...]
--   about         who the client is and what they needed (paragraphs)
--   challenges    the business problems, one per entry (the existing
--                 `challenge` text introduces them)
--   goals         [{title, description}]
--   process       how we worked, in order: [{title, description}]
--   modules       what we built, part by part: [{title, description, images[]}]
--                 (the existing `solution` text introduces them)
--   stack         the technology, grouped: [{group, items[]}]
--   results       [{metric, title, description}], metric e.g. "40%" (the
--                 existing `result` text sums them up)
--   testimonials  [{quote, name, role, company, link}] (company and link
--                 aren't shown for work under NDA)
--
-- Nothing is filled in: existing case studies keep showing what they have.

alter table projects
  add column client        text   not null default '',
  add column country       text   not null default '',
  add column project_year  text   not null default '',
  add column services      text[] not null default '{}',
  add column about         text   not null default '',
  add column challenges    text[] not null default '{}',
  add column goals         jsonb  not null default '[]',
  add column process       jsonb  not null default '[]',
  add column modules       jsonb  not null default '[]',
  add column stack         jsonb  not null default '[]',
  add column results       jsonb  not null default '[]',
  add column testimonials  jsonb  not null default '[]';
