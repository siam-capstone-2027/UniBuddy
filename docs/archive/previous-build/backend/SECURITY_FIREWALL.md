> Historical planning notes, not implemented or launch instructions. Follow backend/README.md instead.

# UniBuddy security and firewall plan

No platform can honestly guarantee CIA-level or hacker-proof protection. UniBuddy will use defence in depth and verify it.

Free initial layer:
- GitHub Pages HTTPS
- Supabase Auth, row-level security and private storage
- Strict university_id isolation in database, storage, vector index and AI context
- Rate limits, abuse reports, block and mute, audit logs
- File type allowlist, malware scan queue, personal-data blocking
- AI prompt-injection defence, source-only answers, citation check, refusal on weak evidence
- Secrets only in provider dashboards, never in GitHub or frontend
- Backups and export before public launch

After funding:
- Cloudflare WAF, bot management, DDoS protection and rate limiting
- Security headers, CSP, HSTS and dependency scanning
- Penetration test, bug bounty and incident response plan
- SIEM alerts, anomaly detection and AI abuse monitoring
