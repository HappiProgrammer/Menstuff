# Requirements Document

## Introduction

This spec covers security hardening for the Shattered/Sonder Node.js application and the introduction of automated dependency management via GitHub Dependabot. The app currently has four known npm vulnerabilities (one critical, one high, two moderate), user data files committed to the repository, `node_modules` tracked in git, no `.env` file exclusion, a hardcoded JWT secret fallback, and no Dependabot or CI security workflow. This work remediates all of these issues and sets up automated alerts for future dependency vulnerabilities.

## Glossary

| Term | Definition |
|------|------------|
| **System** | The Shattered/Sonder Express.js application and its GitHub repository |
| **Dependabot** | GitHub's automated dependency update and security alert service |
| **JWT_SECRET** | The secret key used to sign and verify JSON Web Tokens for authentication |
| **.gitignore** | Git configuration file that lists paths excluded from version control |
| **npm audit** | Node.js tool that reports known vulnerabilities in installed packages |
| **GitHub Actions** | GitHub's CI/CD automation platform |
| **Data files** | JSON files under `data/` containing user accounts, messages, stories, and reels |
| **node_modules** | Directory containing installed npm dependencies |

## Requirements

### Requirement 1: Dependency Vulnerability Remediation

**User Story:** As a developer, I want all known npm vulnerabilities fixed so the application does not run on packages with publicly disclosed security flaws.

#### Acceptance Criteria

1.1 WHEN `npm audit` is run against the project, THE System SHALL report zero high or critical severity vulnerabilities.

1.2 WHEN `npm audit fix` is applied, THE System SHALL update `proxy-addr`, `body-parser`, `qs`, and `semver` to versions that resolve their respective CVEs.

1.3 WHEN dependencies are updated, THE System SHALL continue to start and serve requests correctly.

---

### Requirement 2: Hardened .gitignore

**User Story:** As a developer, I want the repository to never commit sensitive runtime files so that secrets and user data are not leaked through version control.

#### Acceptance Criteria

2.1 THE System SHALL exclude `node_modules/` from git tracking via `.gitignore`.

2.2 THE System SHALL exclude `.env` and all `.env.*` variant files (except `.env.example`) from git tracking via `.gitignore`.

2.3 THE System SHALL exclude the `data/` directory from git tracking via `.gitignore` to prevent user account records, password hashes, and messages from being committed.

2.4 WHEN a developer runs `git status` after the changes, THE System SHALL show `node_modules/` and `data/` as untracked rather than staged or committed.

2.5 THE System SHALL provide a `data/.gitkeep` placeholder file and a `data/README.md` explaining the data directory structure so collaborators can recreate it locally.

---

### Requirement 3: Environment Variable Security

**User Story:** As a developer, I want all secrets sourced exclusively from environment variables so that no secret value is ever hardcoded in source code.

#### Acceptance Criteria

3.1 THE System SHALL remove the hardcoded fallback JWT secret (`sonder_jwt_secret_dev_key_2026_x89f`) from `server.js`.

3.2 IF `JWT_SECRET` is not set in the environment at startup, THEN THE System SHALL log a fatal error and exit the process rather than continue with an insecure default.

3.3 THE System SHALL document `JWT_SECRET` as a required variable in `.env.example`.

3.4 THE System SHALL document `ALLOWED_ORIGINS` and `NODE_ENV` as expected variables in `.env.example`.

---

### Requirement 4: Dependabot Automated Dependency Updates

**User Story:** As a developer, I want Dependabot configured on the GitHub repository so that security patches and version updates are raised automatically as pull requests.

#### Acceptance Criteria

4.1 THE System SHALL include a `.github/dependabot.yml` configuration file that enables Dependabot for the `npm` ecosystem.

4.2 WHEN a new vulnerability or version update is available for an npm dependency, THE System SHALL have Dependabot open a pull request against the `main` branch automatically.

4.3 THE System SHALL configure Dependabot to check for updates on a daily schedule.

4.4 THE System SHALL group patch and minor updates into a single pull request to reduce noise.

---

### Requirement 5: GitHub Actions Security Audit CI

**User Story:** As a developer, I want a GitHub Actions workflow that runs `npm audit` on every push and pull request so that newly introduced vulnerabilities are caught before merging.

#### Acceptance Criteria

5.1 WHEN a push or pull request is made to the `main` branch, THE System SHALL run a GitHub Actions workflow that executes `npm audit --audit-level=high`.

5.2 IF `npm audit` reports any high or critical vulnerabilities, THEN THE System SHALL fail the workflow and block the check.

5.3 THE System SHALL run the security audit workflow on Node.js LTS (v20).

---

### Requirement 6: Remove Tracked Sensitive Files from Git History

**User Story:** As a developer, I want previously committed sensitive files removed from git tracking so they are no longer served by the repository.

#### Acceptance Criteria

6.1 WHEN the updated `.gitignore` is committed, THE System SHALL untrack `node_modules/` and `data/` using `git rm --cached` without deleting the local files.

6.2 THE System SHALL commit the removal of tracked sensitive files as a single dedicated commit with a clear message.

---

### Requirement 7: Push to GitHub

**User Story:** As a developer, I want all security changes pushed to the GitHub remote so the repository reflects the hardened state.

#### Acceptance Criteria

7.1 WHEN all security changes are committed locally, THE System SHALL push the changes to the `origin` remote on the `main` branch.

7.2 THE System SHALL push the `.github/dependabot.yml` and the GitHub Actions workflow file as part of the same push so Dependabot and CI are activated immediately.
