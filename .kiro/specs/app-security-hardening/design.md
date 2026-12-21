# Design Document — App Security Hardening

## Overview

This design covers six concrete changes to the Shattered/Sonder application:

1. Fix four known npm vulnerabilities via `npm audit fix`
2. Rewrite `.gitignore` to exclude `node_modules/`, `data/`, and `.env` files
3. Remove already-tracked sensitive files from git without deleting them locally
4. Harden `server.js` to require `JWT_SECRET` from the environment (no hardcoded fallback)
5. Add `.github/dependabot.yml` for automated daily npm dependency PRs
6. Add `.github/workflows/security-audit.yml` to run `npm audit` on every push/PR

## Architecture

```mermaid
graph TD
    A[Developer pushes code] --> B[GitHub Actions: security-audit.yml]
    B --> C{npm audit --audit-level=high}
    C -->|Pass: 0 high/critical| D[Check passes — merge allowed]
    C -->|Fail: vulnerabilities found| E[Workflow fails — merge blocked]

    F[Dependabot scheduler: daily] --> G[Scans npm registry for updates]
    G --> H{Updates available?}
    H -->|Yes| I[Opens PR against main branch]
    H -->|No| J[No action]

    I --> B
```

## Components and Interfaces

The changes span six files/resources. Each component below defines its interface contract.

| Component | Type | Interface |
|-----------|------|-----------|
| `.gitignore` | Config file | Declarative pattern list; no runtime interface |
| `server.js` | Node.js module | `JWT_SECRET` env var required at process start; exports Express app |
| `.env.example` | Documentation | Lists all env vars with descriptions; never loaded at runtime |
| `.github/dependabot.yml` | GitHub config | Read by GitHub platform; triggers automated PRs |
| `.github/workflows/security-audit.yml` | GitHub Actions | Triggered on push/PR; calls `npm ci` then `npm audit --audit-level=high` |
| `data/README.md` | Documentation | Explains data directory structure for local setup |

## Components and Changes

### 1. `.gitignore` (rewrite)

Replace the current minimal file with a comprehensive Node.js `.gitignore` that covers:
- `node_modules/` — never commit installed packages
- `.env`, `.env.*` (but **not** `.env.example`) — never commit secrets
- `data/` — never commit runtime user data (password hashes, emails, messages)
- Common OS/editor noise (`*.log`, `.DS_Store`, `Thumbs.db`, `.vscode/`)

A `data/README.md` and `data/.gitkeep` are added so collaborators know the directory is required but its contents are intentionally not tracked.

### 2. `npm audit fix`

Runs the standard npm fix to bump transitive dependencies:
- `proxy-addr` → patched version resolving GHSA-jqcg-44mw-7w3h (IP spoofing, critical)
- `body-parser` → ≥1.20.9 resolving GHSA-27r3-jxmh-p828 (DoS, high)
- `qs` → ≥6.13.0 resolving GHSA-x5fp-wj9c-mxmx, GHSA-4mjr-xmp4-gh2g, GHSA-6pq8-jhm2-2vcw (DoS, moderate)
- `semver` → ≥7.6.3 resolving GHSA-rfgr-cjwv-66j6 (ReDoS, moderate)

No direct dependency version changes are expected; all four are transitive.

### 3. `server.js` — JWT secret hardening

**Current code (insecure):**
```js
const JWT_SECRET = process.env.JWT_SECRET || 'sonder_jwt_secret_dev_key_2026_x89f';
```

**Replacement:**
```js
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('[FATAL] JWT_SECRET environment variable is not set. Refusing to start.');
  process.exit(1);
}
```

This ensures the application never runs with a guessable shared secret.

### 4. `.env.example` (updated)

Document all required and expected environment variables:
```
# Required — application will not start without this
JWT_SECRET=your_strong_random_secret_here

# Required for YouTube proxy feature
YOUTUBE_API_KEY=your_youtube_data_api_v3_key_here

# Optional — comma-separated list of allowed CORS origins in production
ALLOWED_ORIGINS=https://your-domain.com

# Set to 'production' to enable secure cookies
NODE_ENV=development

PORT=3000
```

### 5. `.github/dependabot.yml`

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "daily"
    groups:
      patch-and-minor:
        update-types:
          - "patch"
          - "minor"
    target-branch: "main"
    labels:
      - "dependencies"
      - "security"
```

- Checks daily for npm updates
- Groups patch + minor bumps into one PR to reduce noise
- Major version bumps open individual PRs for review
- Targets `main` branch

### 6. `.github/workflows/security-audit.yml`

```yaml
name: Security Audit
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm audit --audit-level=high
```

Fails on any high or critical vulnerability, blocking the merge.

### 7. Git cleanup — remove tracked sensitive files

```bash
git rm -r --cached node_modules/
git rm -r --cached data/
```

This unstages the files from git tracking without deleting them from disk. Combined with the new `.gitignore`, they will never be re-added.

## Data Models

No data model changes. The `data/` directory structure is preserved on disk; it is only removed from git tracking.

## Error Handling

| Scenario | Behavior |
|----------|----------|
| `JWT_SECRET` missing at startup | Process exits with code 1 and a fatal log message |
| `npm audit` finds high/critical CVE | GitHub Actions workflow fails; PR blocked |
| Dependabot PR introduces a regression | CI audit workflow catches it on the PR |

## Testing Strategy

Since this is infrastructure/configuration work rather than application logic, property-based tests are not applicable. The appropriate verification strategy is:

- **Smoke test**: `node server.js` exits with code 1 when `JWT_SECRET` is unset
- **Smoke test**: `node server.js` starts normally when `JWT_SECRET` is set
- **CLI verification**: `npm audit` returns exit code 0 after fixes
- **Git verification**: `git ls-files node_modules data` returns empty after cleanup
- **CI verification**: GitHub Actions workflow passes on a clean push

> Note: Property-based testing is not applicable for this work. The single correctness property below is verified through a smoke test rather than a generative test framework.

## Correctness Properties

### Property 1: JWT Secret Enforcement

IF `JWT_SECRET` is absent from the environment, THEN the process SHALL exit with a non-zero code before accepting any HTTP connections.

**Validates: Requirements 3.2**