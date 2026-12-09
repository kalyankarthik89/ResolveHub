# Local Development Demo Accounts Setup

ResolveHub includes a deterministic demonstration dataset for **local development and testing only**. Demonstration accounts are disabled automatically when `NODE_ENV=production`.

## How Local Demo Credentials Work

1. Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` (which is gitignored).
2. Set a strong `SESSION_SECRET` (32+ characters) and a local-only `DEMO_SEED_PASSWORD` in `backend/.env` (wrap values containing `#` in double quotes so `dotenv` does not parse `#` as a comment).
3. Run the idempotent seed script (or start the dev server with `ENABLE_DEMO_SEED=true`):
   ```bash
   npm --prefix backend run seed
   ```

## Security Safeguards

- **Hashed Storage**: All demonstration passwords are hashed using `scrypt` (`N=16384, r=8, p=1`) with unique 16-byte random salts.
- **No Overwrite on Restart**: Reseeding upgrades legacy Phase 2 placeholder strings (`PHASE3_AUTH_NOT_CONFIGURED`) only once and **never overwrites** existing hashed passwords (e.g., after a password change).
- **Production Disabled**: When `NODE_ENV=production`, `seedDemoData()` refuses to seed privileged accounts (`admin` / `agent`) and `SESSION_SECRET` is strictly required at startup.
- **No Public Registration**: New accounts can only be provisioned by an authenticated Administrator via **Team Directory** (`POST /api/users`).

## Seeded Demonstration Accounts

| Role | Name | Email | Department |
|---|---|---|---|
| `admin` | Priya Nair | `priya.nair@resolvehub.demo` | Infrastructure & Operations |
| `agent` | Marcus Vance | `marcus.vance@resolvehub.demo` | Network Engineering |
| `agent` | Elena Rostova | `elena.rostova@resolvehub.demo` | Security Operations |
| `agent` | Devon Brooks | `devon.brooks@resolvehub.demo` | Workplace Technology |
| `agent` | Kenji Takahashi | `kenji.takahashi@resolvehub.demo` | Cloud & Platform |
| `requester` | Hannah Abbott | `hannah.abbott@resolvehub.demo` | Finance |
| `requester` | Carlos Mendez | `carlos.mendez@resolvehub.demo` | Sales Operations |
| `requester` | Sophia Patel | `sophia.patel@resolvehub.demo` | Product Engineering |
