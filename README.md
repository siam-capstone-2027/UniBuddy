# UniBuddy AIUB Platform Build 6

Multipage university social media and file-sharing pilot for AIUB.

## Catalogue

- 5 faculties
- All listed departments and 25 degree programs
- Semester-wise course plans imported from official AIUB curriculum pages, handbooks and course-outline documents checked on 25 December 2026
- Elective, major and pathway pools kept separate from semester slots
- Placeholder codes and source conflicts preserved with notes
- Mechanical Engineering, BSS Economics and MDS remain pending or partial where official semester data was not extractable
- MEEE, MTEL and EMBA use official course-area, pathway or core grouping where AIUB publishes no semester split

Open `index.html` or serve the folder with a static server.

## Honest pilot limits

This is still a front-end simulation. Real edu-mail verification, cloud database, document storage, malware scanning, OCR, moderation backend, live AI citations, push notifications and store apps are not connected yet.


## Backend

Supabase Auth and database starter are in `backend/`. Follow `backend/README.md` to activate real edu-mail login.
