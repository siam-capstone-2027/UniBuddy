# Unsafe prototype backend — do not deploy

The SQL in `supabase/` is retained from the supplied reference for inspection only. Do not run it for real users or files. Its policies do not consistently isolate universities, allow sensitive profile fields and resource classification to be influenced by untrusted users, and lack an end-to-end storage, authorization and abuse-control design. The UI in this preview does not load or connect to this backend.

A new reviewed backend and migration plan are required. See `../IMPLEMENTATION_REPORT.md` for concrete launch gates and verification steps. Never place a service-role key in client code. The included scripts are **not** a secure migration or deployable baseline.
