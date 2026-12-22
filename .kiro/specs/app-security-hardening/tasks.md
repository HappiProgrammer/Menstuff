# Implementation Plan: App Security Hardening

## Overview

Seven task groups covering: npm vulnerability fixes, `.gitignore` hardening, removal of tracked sensitive files, JWT secret enforcement, Dependabot setup, GitHub Actions CI, and a final push to GitHub.

## Tasks

- [x] 1. Fix npm vulnerabilities
  - [x] 1.1 Run `npm audit fix` to patch `proxy-addr`, `body-parser`, `qs`, and `semver`
    _Requirements: 1.1, 1.2_
  - [x] 1.2 Verify `npm audit` exits with zero high or critical findings after the fix
    _Requirements: 1.1_
  - [x] 1.3 Verify the server still starts and responds to requests after dependency updates
    _Requirements: 1.3_

- [x] 2. Harden `.gitignore`
  - [x] 2.1 Rewrite `.gitignore` to exclude `node_modules/`, `.env`, `.env.*`, and `data/`
    _Requirements: 2.1, 2.2, 2.3_
  - [x] 2.2 Add `data/.gitkeep` placeholder so the directory is preserved for collaborators
    _Requirements: 2.5_
  - [x] 2.3 Add `data/README.md` explaining the data directory and local setup instructions
    _Requirements: 2.5_

- [x] 3. Remove tracked sensitive files from git
  - [x] 3.1 Run `git rm -r --cached node_modules/` to untrack the directory without deleting it locally
    _Requirements: 6.1_
  - [x] 3.2 Run `git rm -r --cached data/` to untrack user data files without deleting them locally
    _Requirements: 6.1_
  - [x] 3.3 Verify `git status` shows `node_modules/` and `data/` as untracked
    _Requirements: 2.4_

- [x] 4. Harden environment variable security in `server.js`
  - [x] 4.1 Remove the hardcoded fallback JWT secret from `server.js`
    _Requirements: 3.1_
  - [x] 4.2 Add a startup guard that logs a fatal error and calls `process.exit(1)` when `JWT_SECRET` is not set
    _Requirements: 3.2_
  - [x] 4.3 Update `.env.example` to document `JWT_SECRET` as required, and add `ALLOWED_ORIGINS`, `NODE_ENV`, and `PORT`
    _Requirements: 3.3, 3.4_

- [x] 5. Add Dependabot configuration
  - [x] 5.1 Create `.github/dependabot.yml` with daily npm update schedule targeting `main`
    _Requirements: 4.1, 4.2, 4.3_
  - [x] 5.2 Configure grouped patch and minor updates in `dependabot.yml` to reduce PR noise
    _Requirements: 4.4_

- [x] 6. Add GitHub Actions security audit workflow
  - [x] 6.1 Create `.github/workflows/security-audit.yml` triggered on push and PR to `main`
    _Requirements: 5.1_
  - [x] 6.2 Configure the workflow to run on Node.js 20 LTS with `npm ci` then `npm audit --audit-level=high`
    _Requirements: 5.2, 5.3_

- [x] 7. Commit and push all changes to GitHub
  - [x] 7.1 Stage and commit the `.gitignore` rewrite and `git rm --cached` removals
    _Requirements: 6.2_
  - [x] 7.2 Stage and commit the `server.js` JWT hardening and `.env.example` update
    _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 7.3 Stage and commit npm audit fix results (`package-lock.json`)
    _Requirements: 1.1, 1.2_
  - [x] 7.4 Stage and commit `.github/dependabot.yml` and `.github/workflows/security-audit.yml`
    _Requirements: 4.1, 5.1_
  - [x] 7.5 Push all commits to `origin main`
    _Requirements: 7.1, 7.2_

## Notes

- Tasks 1 and 2 can be done in parallel (wave 0)
- Tasks 3–6 depend on 1 and 2 completing first (wave 1)
- Task 7 (commit + push) depends on all prior tasks (wave 2)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "2.1", "2.2", "2.3"] },
    { "id": 1, "tasks": ["3.1", "3.2", "3.3", "4.1", "4.2", "4.3", "5.1", "5.2", "6.1", "6.2"] },
    { "id": 2, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5"] }
  ]
}
```

