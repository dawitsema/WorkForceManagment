# Enterprise Access Control System

A comprehensive Node.js Express.js backend system implementing multiple access control models (MAC, DAC, RBAC, RuBAC, ABAC) with advanced security features, audit logging, and backup capabilities.

## Features

### Access Control Models
- **MAC (Mandatory Access Control)**: Security clearance levels (PUBLIC, INTERNAL, CONFIDENTIAL, SECRET, TOP_SECRET)
- **DAC (Discretionary Access Control)**: Resource ownership and permissions
- **RBAC (Role-Based Access Control)**: Role and permission-based access
- **RuBAC (Rule-Based Access Control)**: Custom business rules and policies
- **ABAC (Attribute-Based Access Control)**: Attribute-based access decisions

### Security Features
- **Password Security**: Bcrypt hashing with configurable rounds
- **JWT Authentication**: Access and refresh tokens
- **Multi-Factor Authentication (MFA)**: TOTP-based 2FA with QR codes
- **Account Lockout**: Automatic lockout after failed login attempts
- **Captcha**: SVG captcha for registration
- **Rate Limiting**: Request rate limiting
- **Helmet**: Security headers
- **CORS**: Configurable CORS policies

### Audit & Logging
- **Comprehensive Audit Trails**: All user actions and system events
- **Encrypted Audit Data**: Sensitive data encryption
- **Security Alerts**: Automatic alerts for suspicious activities
- **Risk Assessment**: Risk level classification (LOW, MEDIUM, HIGH, CRITICAL)
- **Winston Logging**: Structured logging with daily rotation

### Backup System
- **Automated Backups**: Cron-based scheduled backups
- **Manual Backups**: On-demand backup creation
- **Backup Restoration**: Restore from backup files
- **Backup Cleanup**: Automatic cleanup of old backups

## Project Structure

```
project-root/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── middlewares/     # Express middlewares
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   └── index.js         # Application initialization
├── logs/                # Application logs
├── backups/             # Database backups
├── tests/               # Test files
├── public/              # Static files
├── client/              # React + Vite frontend
├── .env                 # Environment variables
├── .env.example         # Environment variables template
├── package.json         # Dependencies
└── server.js            # Server entry point
```

## Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Copy `.env.example` to `.env` and configure:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
   - MongoDB connection string
   - JWT secrets
   - Other configuration values

5. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Frontend (WorkForce Administration UI)

The project now includes a Vite + React frontend (`client/`) that offers:

- Secure authentication flow aligned with `/api/auth/*` endpoints
- Role-aware dashboard with live profile data
- User directory with search and status filters
- Audit trail viewer for compliance monitoring

### Running the frontend

In one terminal (backend):
```bash
npm run dev
```

In another terminal (frontend):
```bash
npm run client
```

Environment variables for the UI are defined via Vite conventions. Create `client/.env` if you need to override the defaults:
```
VITE_API_BASE_URL=http://localhost:3000/api
VITE_API_PROXY_TARGET=http://localhost:3000
```

`vite.config.ts` also proxies `/api/*` calls to the backend during local development, so you can usually omit the variables.

## Environment Variables

See `.env.example` for all available environment variables. Key variables:

- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret for JWT access tokens
- `JWT_REFRESH_SECRET`: Secret for JWT refresh tokens
- `BCRYPT_ROUNDS`: Bcrypt hashing rounds (default: 12)
- `MAX_LOGIN_ATTEMPTS`: Maximum login attempts before lockout (default: 5)
- `BACKUP_SCHEDULE`: Cron schedule for backups (default: "0 2 * * *")
- `AUDIT_ENCRYPTION_KEY`: Key for encrypting audit data

## API Endpoints

All endpoints are prefixed with `/api`. Responses are JSON in the form:

```json
{
  "success": true | false,
  "message": "Optional human readable message",
  "data": { ...endpoint specific payload... }
}
```

### Authentication (`/api/auth/*`)

- **`POST /api/auth/register`** – Register a new workforce user.  
  - **Body:** `{ username, email, password, firstName, lastName, attributes? }` (+ optional captcha fields).  
  - **Returns:** Created user object (without password) and a success message.  
  - **Auth:** Public.

- **`POST /api/auth/login`** – Authenticate a user and issue JWT tokens.  
  - **Body:** `{ emailOrUsername, password }`.  
  - **Returns:** `{ user, tokens: { accessToken, refreshToken }, requiresMFA }`.  
  - **Notes:** Tracks login attempts, locks accounts after repeated failures, writes audit logs.

- **`POST /api/auth/refresh`** – Exchange a valid refresh token for a new access/refresh pair.  
  - **Body:** `{ refreshToken }`.  
  - **Returns:** `{ accessToken, refreshToken }`.  
  - **Notes:** Fails if the token is revoked or no longer stored on the user.

- **`POST /api/auth/logout`** – Logical logout for the current session.  
  - **Body:** none.  
  - **Returns:** Success message.  
  - **Notes:** You should drop tokens on the client; refresh token invalidation can be extended.

- **`GET /api/auth/captcha`** – Retrieve a captcha image for bot protection.  
  - **Returns:** `{ sessionId, image }` where `image` is an SVG data URI.  
  - **Use:** Supply `sessionId` and user-entered answer when registering.

- **`POST /api/auth/change-password`** – Change the current user’s password.  
  - **Body:** `{ currentPassword, newPassword }`.  
  - **Returns:** Message on success.  
  - **Auth:** Requires valid access token and recent verification.

- **`POST /api/auth/mfa/setup`** – Begin TOTP MFA enrollment.  
  - **Returns:** `{ secret, qrCode, manualEntryKey }`.  
  - **Auth:** User must be logged in and verified.

- **`POST /api/auth/mfa/verify`** – Confirm MFA setup and enable it.  
  - **Body:** `{ token }` (6‑digit TOTP).  
  - **Returns:** `{ backupCodes: string[], message }` (codes are only shown once).  

- **`POST /api/auth/mfa/disable`** – Disable MFA for the current user.  
  - **Body:** `{ password }`.  
  - **Returns:** Success message.  
  - **Security:** Requires password re‑entry and MFA policies may additionally gate this.

### Users (`/api/users/*`)

- **`GET /api/users/profile`** – Fetch the profile for the authenticated user.  
  - **Returns:** User document with roles, permissions and ABAC attributes, but without secrets.  
  - **Auth:** Requires valid access token and verification.

- **`PUT /api/users/profile`** – Update own profile details and attributes.  
  - **Body (partial):** `{ firstName?, lastName?, attributes? }`.  
  - **Returns:** Updated user object.  
  - **Notes:** Attributes can include `department`, `location`, `clearanceLevel`, etc.

- **`GET /api/users`** – List users with filtering and pagination (admin only).  
  - **Query:** `page`, `limit`, `search`, `role`, `isActive`.  
  - **Returns:** `{ users: User[], pagination: { page, limit, total, pages } }`.  
  - **Auth:** Requires `ADMIN` role (RBAC) plus verification.

- **`GET /api/users/:id`** – Retrieve a single user by ID (admin only).  
  - **Returns:** Full profile for that user (excluding secrets).  

- **`PUT /api/users/:id`** – Admin update of a user.  
  - **Body (partial):** `{ firstName?, lastName?, isActive?, securityLevel?, attributes? }`.  
  - **Returns:** Updated user object.  
  - **Notes:** Security level ties into MAC; attributes drive ABAC decisions.

- **`DELETE /api/users/:id`** – Soft‑delete (deactivate) a user.  
  - **Returns:** Message confirming deactivation.  
  - **Notes:** Sets `isActive = false` instead of physically removing the record.

### Admin – Access Control (`/api/admin/access/*`)

All of these endpoints:

- Require the caller to be authenticated.  
- Require `ADMIN` role (RBAC).  
- Are further constrained by MAC/ABAC where configured.

- **`POST /api/admin/access/assign-role`** – Attach a role to a user.  
  - **Body:** `{ userId, roleId }`.  
  - **Effect:** Adds the role to the user’s `roles` array.

- **`POST /api/admin/access/revoke-role`** – Remove a role from a user.  
  - **Body:** `{ userId, roleId }`.

- **`POST /api/admin/access/grant-permission`** – Grant a fine‑grained permission.  
  - **Body:** `{ userId, permissionId }`.  
  - **Effect:** Adds to `permissions` array, complementing roles.

- **`POST /api/admin/access/revoke-permission`** – Revoke a permission from a user.  
  - **Body:** `{ userId, permissionId }`.

- **`POST /api/admin/access/update-security-level`** – Change a user’s MAC clearance.  
  - **Body:** `{ userId, securityLevel }` where `securityLevel` ∈ `PUBLIC|INTERNAL|CONFIDENTIAL|SECRET|TOP_SECRET`.  
  - **Effect:** Impacts MAC checks for protected resources.

- **`POST /api/admin/access/update-user-attributes`** – Update ABAC attributes for a user.  
  - **Body:** `{ userId, attributes }`.  
  - **Effect:** Used by ABAC policies (department, location, clearanceLevel, etc.).

- **`GET /api/admin/access/roles`** – List all defined roles.  
  - **Returns:** Array of role documents.

- **`GET /api/admin/access/permissions`** – List all defined permissions.  
  - **Returns:** Array of permission documents.

### Admin – Audit & Backups (`/api/admin/audit/*`, `/api/admin/backup/*`)

- **`GET /api/admin/audit/logs`** – Fetch audit log entries.  
  - **Query:** Filters can include time ranges and other criteria (see controller for details).  
  - **Returns:** Array of audit records with user, action, status, risk level and timestamps.

- **`GET /api/admin/audit/statistics`** – Aggregate view of audit activity.  
  - **Returns:** Counts, trends and risk breakdown useful for dashboards.

- **`POST /api/admin/backup/create`** – Trigger a new database backup.  
  - **Returns:** Metadata about the created backup (file name, createdAt, etc.).  
  - **Security:** Typically restricted to high MAC security level via `macMiddleware('CONFIDENTIAL')`.

- **`POST /api/admin/backup/restore`** – Restore from an existing backup.  
  - **Body:** Identifies which backup to restore (file name or ID).  
  - **Security:** Very sensitive; guarded by stricter MAC level (`'SECRET'`) and admin role.

- **`GET /api/admin/backup/list`** – List available backup files.  
  - **Returns:** Array of backups with basic metadata (name, size, createdAt).

## Usage Examples

### Using Access Control Middlewares

```javascript
// MAC (Mandatory Access Control)
const { macMiddleware } = require('./middlewares/mac.middleware');
router.get('/secret', macMiddleware('SECRET'), controller.getSecret);

// DAC (Discretionary Access Control)
const { dacMiddleware } = require('./middlewares/dac.middleware');
router.get('/resource/:id', dacMiddleware(), controller.getResource);

// RBAC (Role-Based Access Control)
const { rbacMiddleware } = require('./middlewares/rbac.middleware');
router.get('/admin', rbacMiddleware({ roles: ['ADMIN'] }), controller.getAdmin);

// RuBAC (Rule-Based Access Control)
const { rubacMiddleware } = require('./middlewares/rubac.middleware');
const rules = [
  {
    type: 'TIME_BASED',
    allowedDays: [1, 2, 3, 4, 5], // Monday-Friday
    allowedHours: { start: 9, end: 17 },
  },
];
router.get('/resource', rubacMiddleware(rules), controller.getResource);

// ABAC (Attribute-Based Access Control)
const { abacMiddleware } = require('./middlewares/abac.middleware');
const policy = {
  subject: {
    department: 'IT',
    minClearanceLevel: 3,
  },
  resource: {
    type: 'DOCUMENT',
  },
  action: {
    action: 'READ',
  },
};
router.get('/document', abacMiddleware(policy), controller.getDocument);
```

## Security Best Practices

1. **Change default secrets**: Update all JWT secrets and encryption keys in production
2. **Use strong passwords**: Enforce password complexity requirements
3. **Enable MFA**: Encourage users to enable multi-factor authentication
4. **Monitor audit logs**: Regularly review audit logs for suspicious activities
5. **Regular backups**: Ensure backups are running and tested
6. **Keep dependencies updated**: Regularly update npm packages
7. **Use HTTPS**: Always use HTTPS in production
8. **Rate limiting**: Configure appropriate rate limits
9. **CORS**: Configure CORS to allow only trusted origins
10. **Environment variables**: Never commit `.env` files

## Testing

Run tests:
```bash
npm test
```

## License

ISC

## Support

For issues and questions, please open an issue on the repository.

