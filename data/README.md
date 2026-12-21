# data/

This directory holds the application's JSON flat-file database. It is **intentionally excluded from git** to prevent committing user accounts, password hashes, messages, and other sensitive runtime data.

## Local setup

The server expects the following files to exist at startup:

| File | Description |
|------|-------------|
| `users.json` | User account records (email, hashed password, username, avatar) |
| `messages.json` | Private messages between users |
| `stories.json` | Anonymous community story posts |
| `reels.json` | Reel/media post records |

Each file must contain a valid JSON array `[]` to start. Example:

```bash
echo "[]" > data/users.json
echo "[]" > data/messages.json
echo "[]" > data/stories.json
echo "[]" > data/reels.json
```

## Security note

Never commit files from this directory. The `.gitignore` at the project root ensures they are excluded, but double-check with `git status` before pushing.
