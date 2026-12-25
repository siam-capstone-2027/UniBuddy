# STOP: Prototype only — do not deploy this backend

The included SQL is an unreviewed prototype, **not a secure production backend**. It must not be run for real users or real files. The original policies allow users to change sensitive profile fields (including role), users can assign their own resource lane, and reads are not isolated by university. Authentication, storage policies, review, malware scanning, abuse protection and backups require redesign and independent verification. Do not use the setup instructions below until these issues are fixed.

---

# UniBuddy backend setup

Build 5 starts the real backend with Supabase Auth, Postgres, Row Level Security and private document storage.

## One-time setup by project owner

1. Create a free Supabase project named `UniBuddy` in your own account.
2. In Supabase Authentication settings, enable Email provider and email confirmation.
3. Add redirect URLs:
   - `https://siam-capstone-2027.github.io/UniBuddy/login.html`
   - `http://localhost:8765/login.html`
4. Open SQL Editor and run `backend/supabase/01_schema.sql`.
5. Run `backend/supabase/02_seed_catalogue.sql`.
6. Copy Project URL and anon public key from Project Settings, API.
7. Paste them into `assets/config.js`.
8. Never paste the service_role key into frontend code or GitHub.

After step 7, signup sends a real verification email only to `@student.aiub.edu` and `@aiub.edu`, password login uses Supabase Auth, and profiles are created automatically.

## Security model

- Database trigger rejects non-AIUB signup email.
- RLS protects profiles, resources, posts, comments, reactions and reports.
- Document bucket is private.
- AI document chunks have no public write policy. Production AI indexing must run server-side with a read-only answer path.

## Account creation fields

Signup collects account type (student, teacher or alumni), university, faculty, department, degree program, admission or joining year, and passing year or most probable passing year for students and alumni. Faculty and department choices cascade from the AIUB catalogue. Probable passing year is suggested from program duration and remains editable.
