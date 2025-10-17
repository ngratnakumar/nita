# Laravel API Roadmap

The existing Node prototype will be replaced with a Laravel 11 application backed by PostgreSQL. The goal is to expose a secure API surface that the React SPA consumes. Below is a suggested breakdown to accelerate development.

## 1. Bootstrap the project

```bash
composer create-project laravel/laravel ncra-access
cd ncra-access
php artisan key:generate
php artisan sail:install # optional
```

Recommended packages:

- `laravel/sanctum` for SPA token auth
- `spatie/laravel-permission` for RBAC and role scopes
- `laravel-auditing/laravel-auditing` (or custom observers) for audit trails
- `directorytree/ldaprecord` for LDAP integration
- `spatie/crypto` for encrypting sensitive fields

## 2. Domain-driven folders

Under `app/` introduce bounded contexts to keep logic isolated:

```
app/
  Auth/
  Onboarding/
  Resources/
  Notifications/
  Audit/
  Settings/
```

Each context exposes:

- HTTP controllers (`Http/Controllers`)
- Actions / services (`Actions/`, `Services/`)
- Request validators (`Http/Requests`)
- Data transfer objects (`Data/`)

## 3. Database design (PostgreSQL)

Create migrations for the core tables:

| Table | Highlights |
| --- | --- |
| `users` | email, username, status enum, profile JSONB, validity window |
| `authorities` | `user_id`, `department`, `resource_scopes` JSONB |
| `roles` / `model_has_roles` | via spatie-permission |
| `ldap_settings` | single-row config with encrypted bind secret |
| `resource_requests` | polymorphic: type (machine/vpn/disk), payload JSONB, status, authority ref |
| `machines` | inventory master data + assignment pivot |
| `vpn_accounts` | generated credentials, linked machines |
| `disk_allocations` | storage quotas, expiry, disclaimers |
| `notifications` | polymorphic target (user/admin/authority), message, read flag |
| `audit_logs` | actor id, action enum, resource, diff snapshot |
| `tokens` | hashed API tokens, scope array, expiry timestamp |

Use PostgreSQL enums for statuses to keep integrity (e.g. `CREATE TYPE onboarding_status AS ENUM (...)`).

## 4. API surface

Group routes under `/api/v1`. Suggested structure in `routes/api.php`:

```php
Route::prefix('v1')->group(function () {
    Route::post('user/register', RegisterController::class);
    Route::post('user/verify-email', VerifyEmailController::class);
    Route::post('user/login', LoginController::class);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('auth/session', SessionController::class);
        Route::post('auth/token', RefreshTokenController::class);
        Route::post('auth/logout', LogoutController::class);

        Route::get('user/profile', ProfileController::class);
        Route::get('user/resources/overview', UserResourceOverviewController::class);
        Route::post('resource/request', CreateResourceRequestController::class);
        Route::get('resource/requests', ListResourceRequestsController::class);
        Route::get('notifications', NotificationsController::class);
        Route::post('notifications/mark-read', MarkNotificationsController::class);
        Route::get('user/onboarding-timeline', TimelineController::class);
        Route::post('user/resend-verification', ResendVerificationController::class);

        Route::middleware('role:admin')->group(function () {
            Route::get('admin/overview', AdminOverviewController::class);
            Route::get('admin/settings', SettingsShowController::class);
            Route::post('admin/settings', SettingsUpdateController::class);
            Route::post('admin/resource/approve', ResourceApprovalController::class);
            Route::get('admin/machines', MachinesController::class);
            Route::post('admin/machines', MachinesController::class);
            Route::get('audit/logs', AuditLogController::class);
        });

        Route::middleware('role:authority|admin')->group(function () {
            Route::get('authority/queue', AuthorityQueueController::class);
            Route::post('authority/decision', AuthorityDecisionController::class);
        });
    });
});
```

Apply request/response transformers (Laravel API resources) to keep payloads consistent with the SPA models set up in `src/pages`.

## 5. LDAP integration

- Store LDAP config in `ldap_settings` table via a single row (id = 1) and cache it.
- Use `ldaprecord` to create a `LdapAuthenticator` service that handles bind attempts after onboarding.
- During login: if user has `username` assigned and `status=approved`, try LDAP bind first, fall back to email password for emergency access.
- Provide admin endpoints to test bind connectivity.

## 6. Token strategy

Use Laravel Sanctum for first-party SPA. For admin-issued API tokens:

- Generate via `Sanctum::personalAccessTokenFactory()` with custom abilities (`['resources:read', 'audit:write']`).
- Hash token values before storage; show full token only at creation.
- Add expiry enforcement via middleware checking `expires_at` on the `personal_access_tokens` table.

## 7. Audit logging

Implement a `RecordsAudit` trait that dispatches audit events via queue. Store diff payloads (old/new values) and metadata (IP, user-agent).

- For onboarding decisions, capture authority comments.
- For token issuance, store truncated token hash.
- Expose `GET /audit/logs` with pagination, filters (actor, resource, date range).

## 8. Notifications

Leverage Laravel notifications with database channel:

```php
$user->notify(new ApprovalRequestNotification($resourceRequest));
```

Augment with mail channel based on admin toggles. Provide query scopes for `scope(self|authority|admin)` to align with SPA filters.

## 9. Jobs & housekeeping

Schedule tasks via `app/Console/Kernel.php`:

- Daily job to expire onboarding requests older than 10 days.
- Cleanup job to revoke tokens past expiry.
- Reminder emails for pending approvals after 48 hours.
- Disk allocation check to flag inactive data for deletion warnings.

## 10. Testing

- Pest / PHPUnit feature tests per module.
- Integration tests for LDAP service (mock server for CI).
- API schema contract tests using `laravel-json-api` or `OpenAPI` snapshots.
- Seeders for demo data to mirror SPA fixtures.

## 11. Deployment checklist

- Environment variables for DB, LDAP, SMTP, queue (Redis), and session driver.
- Supervisord / Horizon for queue workers.
- SQL migrations with Liquibase-style change log export for compliance.
- Backup strategy: nightly `pg_dump`, encrypted S3 storage, restore runbooks.

Once the Laravel app skeleton exists, update the SPA `.env` with `VITE_API_BASE_URL` to point at `/api/v1` and align the response shapes with the React pages already scaffolded.

## 12. Bootstrap admin account

- After running the initial migrations, execute `sql/seed_admin.sql` against the PostgreSQL database to provision a bootstrap administrator.
- Credentials: `ncrasys@ncra.tifr.res.in` / `Ncra.123$` (hashed in the seed script); mandate a password change immediately after verification.
- Force a password reset immediately after first login; treat this user as a temporary break-glass account for system verification.
