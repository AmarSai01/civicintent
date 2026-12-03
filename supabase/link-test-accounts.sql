-- Run after creating the five test accounts (Authentication → Users → Add user, all with the
-- password you put in DEMO_ACCOUNT_PASSWORD):
--   meera@civicintent.test, ravi-s@civicintent.test, ravi-l@civicintent.test,
--   officer@civicintent.test, admin@civicintent.test
-- Links each account to the CivicIntent person it plays, in the shared "demo" workspace.
insert into public.profiles (user_id, person_id, workspace_id)
select u.id, 'u-' || split_part(u.email, '@', 1), 'demo'
from auth.users u
where u.email in ('meera@civicintent.test', 'ravi-s@civicintent.test', 'ravi-l@civicintent.test', 'officer@civicintent.test', 'admin@civicintent.test')
on conflict (user_id) do nothing;
