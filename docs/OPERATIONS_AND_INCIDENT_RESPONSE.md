# Legends of the Deep — Operations, Incident Response & Safe Updates (V21)

## 1. Server-Enforced Phased Release Channels

Release access is governed strictly by server environment variables (never client-side toggles):

| Channel (`RELEASE_CHANNEL`) | Purpose | Access Control |
|---|---|---|
| `internal_development` | Internal developer QA & diagnostics | Optional `PLAYTEST_INVITE_CODE` |
| `closed_community_playtest` | Controlled community playtest (V21 default) | Optional server-enforced `PLAYTEST_INVITE_CODE` on registration & guest entry |
| `public_beta` | Open beta testing | Open registration + rate limits + abuse reporting |
| `production` | Full public launch | Requires external managed DB, persistent `SESSION_SECRET`, `ADMIN_ACCESS_KEY`, and all Launch Gates A–J green |

### Required Production Environment Variables
- `NODE_ENV=production`
- `SESSION_SECRET` (32+ byte random string)
- `ADMIN_ACCESS_KEY` (16+ byte random operator key protecting `/api/admin/*`)
- `TRUST_PROXY="1"` (only when behind a trusted HTTPS reverse proxy)
- `RELEASE_CHANNEL="closed_community_playtest"` (or `public_beta` / `production` once external DB migration is complete)
- `PLAYTEST_INVITE_CODE` (set to restrict Closed Playtest onboarding to invited testers)

---

## 2. Incident Response Playbook (Procedures A–D)

### Procedure A: Game Unavailable / Server Crash / Outage
1. **Verify Health**: Check `GET /api/health` and `GET /api/release/status`.
2. **Confirm Offline Impact**: Single-player voyages continue to run in player browsers offline; only Shared Ocean sessions, live `/ws/social` chat, guilds, and online bug submission are affected.
3. **Inspect Process & Logs**: Check host container/process logs for OOM, uncaught exceptions, or port binding conflicts on `PORT=3000`.
4. **Check Disk & Data Integrity**: Verify `data/world-store.json`, `data/community-store.json`, and `data/playtest-reports.json` are valid JSON and disk is not full.
5. **Restart & Smoke Test**: Restart the Node/Express server (`npm start`), verify `GET /api/health` returns `200 OK`, and confirm WebSocket upgrade on `/ws/ocean` and `/ws/social`.
6. **Communicate Honestly**: Post a brief status note in announcements if multiplayer downtime exceeded 5 minutes.

### Procedure B: Save System Failure or Corruption
1. **Immediate Player Mitigation**: Direct affected players to **Settings -> World & Save -> Export JSON Backup** immediately and check whether rolling backup recovery restored their active slot (Slots 1–3).
2. **Ship Stuck vs Save Corrupt**: If the player is stuck on geometry, instruct them to use **Emergency Harbor Tow (Unstuck Ship)** in Pause -> World & Save rather than resetting their save.
3. **Reproduce & Isolate**: Collect the exported save JSON (contains zero credentials) and check `parseSaveDataWithRecovery()` in `src/game/simulation.ts`.
4. **Never Silently Wipe Saves**: Any schema migration must preserve V1–V21 save fields with safe defaults; verify via `v17Platform.test.ts` and `v20ReleaseQa.test.ts`.
5. **Hotfix & Verify**: Patch the migration/parser, add a regression test with the malformed fixture, and verify backward compatibility before deploying.

### Procedure C: Security Issue, Unauthorized Access, or Severe Abuse
1. **Contain Immediately**:
   - Rotate `SESSION_SECRET` (invalidates all active player Bearer tokens immediately) and `ADMIN_ACCESS_KEY` (invalidates operator tokens).
   - Enable `PLAYTEST_INVITE_CODE` or switch `RELEASE_CHANNEL=internal_development` if registration abuse is active.
2. **Audit Access**: Inspect `data/world-store.json` audit entries and verify `TRUST_PROXY` is `"0"` unless behind a verified reverse proxy.
3. **Player Safety Mitigation**: Direct impacted players to use **Community Hub [8] -> Safety & Privacy** to immediately **Mute** and **Block** abusive accounts and set profile visibility to **Friends Only** or **Private**.
4. **Patch & Verify**: Fix the root vulnerability, add an automated security regression test (`v20ReleaseQa.test.ts` / `v21CommunityLaunch.test.ts`), run `npm run lint`, `npm run build`, and `bun audit`.
5. **Transparent Notice**: If accounts or data were affected, communicate clearly with players once contained.

### Procedure D: Major Gameplay Bug, Soft-Lock, or Economy Exploit
1. **Triage in Release & Ops**: Open **Community Hub [8] -> Release & Ops**, locate the incoming `iss_*` record, set status to `confirmed`, add clear workaround notes, and toggle **Show in Public Known Issues** so all players see the workaround immediately.
2. **Reproduce & Assess Severity**: Verify whether the issue affects single-player saves, Shared Ocean economy, or leaderboards.
3. **Patch with Regression Test**: Fix the pure simulation/server logic first, add a `node:test` case, and run the full test suite.
4. **Promote Status**: Move the issue through `in_progress` -> `fixed` -> `verified` -> `closed` after confirming in a real browser.

---

## 3. Nine-Step Safe Update & Rollback Procedure

1. **Snapshot Data**: Back up `data/world-store.json`, `data/community-store.json`, and `data/playtest-reports.json` before every deployment.
2. **Bump Version & Changelog**: Update `src/game/version.ts` (`GAME_VERSION_INFO` and structured `newFeatures`, `improvements`, `bugFixes`, `knownIssues`) and `package.json`.
3. **Verify Save Compatibility**: Confirm existing V1–V21 local save fixtures and server JSON stores load with zero data loss.
4. **Run Automated Suite**: Execute all unit and integration tests (`src/game/*.test.ts` and `server/*.test.ts`).
5. **Typecheck & Production Build**: Run `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) with zero errors.
6. **Live Browser Verification**: Verify Title/Welcome, Community Hub, Support/Bug Reporting, and live 3D gameplay (`?autostart=1`) with zero console errors.
7. **Deploy Build**: Deploy the updated build artifact and restart the server process cleanly.
8. **Post-Deploy Smoke Check**: Verify `GET /api/health`, `GET /api/release/status`, auth login/guest, and WebSocket connectivity.
9. **Rollback Trigger & Execution**:
   - Trigger rollback immediately if `/api/health` fails, startup crashes, save loading regresses, or critical gameplay soft-locks occur.
   - Restore the previous release build artifact, restore pre-update `data/*.json` backups only if server schema mutated, restart the server, and publish a Known Issues notice explaining the rollback.

---

## 4. Launch Gates A–J & Honest Release Readiness

| Gate | Area | V21 Status | Notes |
|---|---|---|---|
| A | Core Gameplay Stability | PASSED | Verified across automated tests & live browser gameplay |
| B | Save Reliability | PASSED | 3 local slots, rolling backup, JSON export/import, V1–V20 compatibility |
| C | Player Onboarding | PASSED | Welcome / Returning Captain summary, First Voyage, 9-category Handbook |
| D | UI & Visual Quality | PASSED | Verified at 1440×900 & 1024×768 with zero horizontal overflow |
| E | Performance Stability | PASSED | Low/Medium/High/Ultra presets + optional `?devperf=1` monitor |
| F | Multiplayer & Community Safety | PASSED | Authoritative WS, verified leaderboards, mute/block/report/privacy |
| G | Feedback & Bug Reporting | PASSED | 10 categories, Expected/Actual fields, duplicate guard, structured Issue Tracker |
| H | Production Env & Persistence | BLOCKED (for Production) | Local atomic JSON persistence + ephemeral `SESSION_SECRET` in preview; attach external DB + persistent secrets before Production |
| I | Security Hygiene | PASSED | Scrypt hashing, HMAC sessions, XFF guard, WS flood limits, server-enforced admin auth |
| J | Operations & Rollback | PASSED | Incident Procedures A–D & 9-step Update/Rollback playbook documented |

**Recommended Stage**: **CLOSED COMMUNITY PLAYTEST** (eligible for Public Beta once `SESSION_SECRET` & hosting are configured; Production requires managed external database migration).

---

## 5. Publication & Discovery Readiness Checklist (Manual — Never Auto-Published)
- [ ] Final verified game title, short pitch, and truthful feature list reviewed
- [ ] Real in-game screenshots captured from current build (`1440×900` gameplay, harbor, sailing, Veil of Stars)
- [ ] Release channel (`RELEASE_CHANNEL`) and optional `PLAYTEST_INVITE_CODE` set on target host
- [ ] Persistent `SESSION_SECRET`, `ADMIN_ACCESS_KEY`, HTTPS TLS, and `TRUST_PROXY="1"` configured
- [ ] External managed database attached before removing Closed Playtest / Beta label
- [ ] Public Known Issues and Support Center links verified on live URL
