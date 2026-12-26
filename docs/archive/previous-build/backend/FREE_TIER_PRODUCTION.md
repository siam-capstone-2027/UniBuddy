> Historical planning notes, not implemented or launch instructions. Follow backend/README.md instead.

# UniBuddy free-tier production plan

Initial level uses only free services until funding is confirmed.

- Hosting: GitHub Pages free
- Backend and database: Supabase free tier
- Auth: Supabase Auth with edu-mail verification
- Storage: Supabase Storage free tier first, Cloudflare R2 free allowance only if terms allow
- Email: Supabase Auth email first, no paid transactional email until funding
- AI: free-tier quota where official terms allow, plus local catalogue fallback, strict rate limits and caching
- Monitoring: GitHub and Supabase built-in logs first
- Analytics: none or privacy-friendly free tier only
- App stores: delay paid developer accounts until funding, use PWA install first

Production-ready gate before public launch:
1. Owner creates Supabase project and runs schema, seed and profile migrations.
2. Add Supabase URL and anon key only, never service role key.
3. Verify edu-mail signup, login, reset, profile fields and row-level security.
4. Verify upload rights lanes, private storage, download permission and takedown.
5. Verify university isolation in database, storage, vector index and AI context.
6. Verify moderation, report, block, audit log and backup export.
7. Test phone, tablet, laptop and desktop in light and dark mode.
8. Publish privacy, terms, copyright and community rules.

Honest limit: code and UI can be production-shaped now, but real production readiness is verified only after owner-owned free backend accounts are connected and the gate above passes.
