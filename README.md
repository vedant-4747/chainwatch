# ChainWatch

**Ethereum wallet monitoring and transaction review, in one dashboard.**

ChainWatch is a MERN application for organizing monitored Ethereum addresses, synchronizing their normal transaction history on demand, and reviewing successful transfers above a configurable ETH threshold. Alerts are threshold matches for human review—not machine-learning results or proof of fraud.

![Node.js 20.19+](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=nodedotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111827)
![Express 5](https://img.shields.io/badge/Express-5-111827?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)

<p align="center">
  <img src="docs/screenshots/02-dashboard.png" alt="ChainWatch dashboard showing synthetic wallet totals, transaction activity charts, flagged transfers, recent activity and monitored wallets" width="100%">
</p>

**Explore the read-only demo:** run the local application and choose **Explore Demo**. It uses deterministic synthetic records and requires no account or Etherscan key; the API server itself still requires its MongoDB and JWT configuration.

**Quick links:** [Features](#features) · [Architecture](#system-architecture) · [Setup](#installation) · [API](#api-reference) · [Tests](#testing-and-verification) · [AI development experience](#ai-development-experience--code0)

---

## The problem

People who oversee several Ethereum addresses can find it difficult to keep address labels, transaction histories and unusually large transfers in one reviewable place. A configurable threshold gives an operator a simple, understandable way to surface successful transfers for attention.

## The solution

ChainWatch combines a wallet address book, user-triggered transaction synchronization, searchable transaction history, threshold alerts and dashboard analytics. It also provides a read-only synthetic demo so the main screens can be explored without creating an account or contacting a blockchain provider.

Threshold alerts are deterministic amount comparisons. They do not classify intent, detect fraud, use machine learning, or imply real-time monitoring.

## Features

- **Authentication and sessions:** registration and login, password hashing, signed JWTs in HttpOnly cookies, CSRF protection, session restoration and logout.
- **Wallet management:** add Ethereum addresses with labels, rename labels, copy full addresses, remove wallets and synchronize each wallet manually.
- **Transaction synchronization:** fetches Ethereum mainnet normal transactions from Etherscan API V2 when requested; records are upserted to prevent duplicate user/chain/hash entries.
- **Transaction explorer:** search transaction hashes and addresses; filter by wallet, direction, status, threshold flag and date; paginate results and inspect transaction details.
- **Threshold alerts:** configure a per-user ETH threshold. Only successful transfers strictly greater than the threshold are flagged; exact matches are not.
- **Dashboard analytics:** wallet and transaction counts, successful transferred ETH, flagged count, daily activity, direction totals, recent transactions and last synchronization.
- **Read-only synthetic demo:** five labelled wallets and 80 deterministic records across 30 dates (November 20–December 19, 2026), including incoming, outgoing and watched-wallet-to-watched-wallet transfers, success/failure/pending states, and exact-threshold examples. Demo endpoints do not read or write MongoDB and do not call Etherscan.
- **Responsive interface:** landing page, dashboard, wallet, transaction, alert, settings and authentication screens, with responsive navigation, loading/error states and empty states.
- **Validation and error handling:** server-side request validation, wallet ownership checks, rate limits on authentication and synchronization, and a centralized JSON error format.

## Screenshots

The screenshots below were captured from the running local application. Demo screenshots contain synthetic data.

<details>
  <summary>View the application screenshot gallery</summary>

  <p><strong>Landing page</strong> — product overview and a demo-data dashboard preview.</p>
  <img src="docs/screenshots/01-landing-page.png" alt="ChainWatch landing page with product overview, synthetic dashboard preview, features and how-it-works sections" width="100%">

  <p><strong>Wallet management</strong> — five labelled synthetic addresses and per-wallet activity counts.</p>
  <img src="docs/screenshots/03-wallet-management.png" alt="Read-only demo wallet page showing five labelled synthetic addresses and transaction counts" width="100%">

  <p><strong>Transaction explorer</strong> — filters, paginated history and synthetic transaction records.</p>
  <img src="docs/screenshots/04-transaction-explorer.png" alt="Read-only demo transaction explorer showing available filters and the first page of synthetic transactions" width="100%">

  <p><strong>Transaction details</strong> — amount, status, addresses, timestamp and the synthetic-record explorer-link notice.</p>
  <img src="docs/screenshots/05-transaction-details.png" alt="Transaction detail drawer for a synthetic transfer, with the external explorer link unavailable notice" width="100%">

  <p><strong>Threshold alerts</strong> — successful above-threshold transfers and the non-fraud explanation.</p>
  <img src="docs/screenshots/06-threshold-alerts.png" alt="Read-only demo alerts page with the 10 ETH sample threshold and flagged synthetic transfers" width="100%">

  <p><strong>Authentication</strong> — blank login form; no account details are shown.</p>
  <img src="docs/screenshots/07-authentication.png" alt="ChainWatch login page with empty email and password fields" width="100%">

  <p><strong>Mobile dashboard</strong> — responsive dashboard at a narrow viewport.</p>
  <img src="docs/screenshots/08-mobile-dashboard.png" alt="Full-page mobile layout of the ChainWatch synthetic demo dashboard" width="340">
</details>

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, JavaScript |
| Styling | Tailwind CSS 4 Vite integration and application CSS |
| API client | Axios with credentialed requests |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Authentication | JSON Web Tokens, `HttpOnly` cookies, `bcryptjs`, signed double-submit CSRF tokens |
| External data | Etherscan API V2 normal-transaction endpoint |
| Charts and icons | Recharts, Lucide React |
| Notifications | React Hot Toast |
| Backend tests | Jest, Supertest, MongoDB Memory Server |
| Frontend checks | Oxlint, Node.js built-in test runner, Vite production build |
| AI-assisted development | CodeZero (Code0) with GitHub Copilot CLI; later frontend work also used GitHub Copilot Agent |

## System architecture

```mermaid
flowchart LR
  Browser["React application<br/>React Router pages"]
  Axios["Axios client<br/>withCredentials + CSRF helper"]
  Express["Express REST API"]
  Http["Helmet, CORS, JSON and cookie middleware"]
  CSRF["CSRF and route validation"]
  Auth["JWT cookie authentication<br/>on private API routes"]
  Controllers["Route controllers"]
  Services["Transaction query and sync services"]
  Models["Mongoose models"]
  Mongo[("MongoDB")]
  Etherscan["Etherscan API V2<br/>manual normal-transaction sync"]
  Demo["Read-only demo service<br/>static synthetic records"]

  Browser --> Axios --> Express
  Express --> Http --> CSRF
  CSRF --> Auth --> Controllers
  Controllers --> Services
  Services --> Models --> Mongo
  Services --> Etherscan
  Controllers --> Demo
```

The browser uses Axios with credentials enabled. Before a state-changing request, the shared mutation helper obtains a CSRF token and sends it in `x-csrf-token`; the browser also sends the corresponding cookie. Express applies security, CORS, parsing and CSRF middleware before mounting the REST routes. Protected controllers use the signed authentication cookie and scope database queries by the authenticated user's ID. A manual sync request calls the Etherscan service; the demo routes instead read a separate in-memory dataset and never access the live collections.

## Database design

```mermaid
erDiagram
  USER ||--o{ WALLET : owns
  USER ||--o{ TRANSACTION : scopes
  WALLET }o--o{ TRANSACTION : "referenced by walletIds"

  USER {
    ObjectId _id
    String email "unique, lowercase"
    String passwordHash "select false"
    String thresholdEth "decimal ETH string"
    Date createdAt
    Date updatedAt
  }
  WALLET {
    ObjectId _id
    ObjectId userId "ref User"
    String address
    String addressLower
    String label
    Date lastSyncedAt
    Date createdAt
    Date updatedAt
  }
  TRANSACTION {
    ObjectId _id
    ObjectId userId "ref User"
    ObjectId walletIds "array of refs"
    Number chainId
    String hash
    String fromAddress
    String toAddress
    String valueWei "integer decimal string"
    Number blockNumber
    Date timestamp
    String status
    String direction
    Boolean isFlagged
    String gasUsed
  }
```

The `User`, `Wallet` and `Transaction` schemas are in `server/src/models/`. References are MongoDB ObjectIds; ownership is enforced in application queries, not by relational foreign-key constraints.

- `User.email` is unique. `passwordHash` is excluded from normal query projections. The per-user threshold is stored as a decimal ETH string.
- `Wallet` stores both the display address and lowercase comparison key. The compound unique index `(userId, addressLower)` prevents the same address being added twice by one user while allowing different users to monitor the same public address.
- `Transaction.valueWei` and `gasUsed` are decimal strings, avoiding IEEE-754 conversion of raw integer wei. `BigInt` is used for threshold comparisons and exact totals; formatted ETH is derived for API/UI output.
- The compound unique index `(userId, chainId, hash)` supports idempotent synchronization. Transactions also store a `walletIds` array so a transfer between two monitored wallets is represented once for that user and can be associated with both wallets.

## Project structure

```text
chainwatch/
├── client/
│   ├── src/
│   │   ├── api/                 # Axios client and CSRF mutation helper
│   │   ├── components/          # Shared UI, tables, dialogs, charts and shell
│   │   ├── context/             # Authentication session context
│   │   ├── pages/               # Landing, auth and application routes
│   │   └── utils/               # ETH/date formatting and chart data
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/              # Environment validation and MongoDB lifecycle
│   │   ├── controllers/         # HTTP handlers
│   │   ├── data/                # Deterministic demo records
│   │   ├── middleware/          # Authentication, CSRF, validation and errors
│   │   ├── models/              # Mongoose schemas
│   │   ├── routes/              # REST route definitions
│   │   ├── services/            # Etherscan, sync, query and demo logic
│   │   └── utils/               # Errors, async wrapper and ETH/wei conversion
│   ├── tests/                   # Jest/Supertest tests and ephemeral DB helper
│   ├── .env.example
│   └── package.json
└── docs/
    └── screenshots/
```

The client separates route-level pages from reusable components and API/format helpers. The server separates transport concerns (routes, controllers and middleware) from data access (models) and domain operations (services).

## Prerequisites

- Git.
- Node.js **20.19 or later** (or Node.js 22.12 or later). Vite and Mongoose declare these minimums; this checkout was verified with Node.js 26.15.1.
- npm with lockfile-v3 support; verified here with npm 11.21.3.
- A reachable MongoDB instance for starting the complete backend and using authenticated features.
- An Etherscan API V2 key only if you intend to synchronize real wallet history. The demo does not need it.

## Installation

Clone the public repository and install both lockfile-pinned packages:

```powershell
git clone https://github.com/vedant-4747/chainwatch.git
Set-Location chainwatch
npm.cmd ci --prefix server
npm.cmd ci --prefix client
```

On macOS/Linux, use `cd chainwatch`, then `npm ci --prefix server` and `npm ci --prefix client`.

Create a **local-only** backend environment file:

```powershell
Copy-Item server\.env.example server\.env
```

On macOS/Linux: `cp server/.env.example server/.env`.

Edit `server/.env` locally. At minimum, set a MongoDB URI and a private JWT secret. For a local MongoDB instance, a safe URI shape is `mongodb://127.0.0.1:27017/chainwatch`. Generate a secret locally, for example:

```powershell
node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Use the generated output as `JWT_SECRET`; it must be at least 32 characters. Never put secrets in `client/.env`, source code, screenshots or Git. Both `.env` files are ignored by Git.

### Environment variables

| Variable | Required? | Purpose |
|---|---|---|
| `PORT` | Optional; defaults to `5000` | Express listening port. |
| `MONGO_URI` | **Required to start the backend** | MongoDB connection string. |
| `JWT_SECRET` | **Required to start the backend** | Private signing key; at least 32 characters. |
| `JWT_EXPIRES_IN` | Optional; defaults to `1d` | JWT lifetime accepted by `jsonwebtoken`. |
| `ETHERSCAN_API_KEY` | Optional for app/demo; needed for wallet sync | Etherscan API V2 key used only by the backend. |
| `CLIENT_URL` | Optional; defaults to `http://localhost:5173` | Allowed credentialed browser origin for CORS/CSRF checks. |
| `FLAG_THRESHOLD_ETH` | Optional; defaults to `10` | Initial threshold assigned to newly registered users. Existing users have their own stored threshold. |
| `VITE_API_URL` | Optional; empty by default | Frontend API base URL. Leave empty to use `/api` and the Vite proxy to `http://localhost:5000`. This is a public client setting, not a place for secrets. |

The backend loads `server/.env`; the Vite client reads `client/.env`. Only client variables prefixed with `VITE_` are exposed to browser code.

The client does not need an environment file for the default local proxy. If you need a custom API origin, create `client/.env` from `client/.env.example` (`Copy-Item client\.env.example client\.env` in PowerShell, or `cp client/.env.example client/.env` on macOS/Linux) and set `VITE_API_URL`.

## Run locally

Start the backend in one terminal:

```powershell
npm.cmd run dev --prefix server
```

Start the frontend in a second terminal:

```powershell
npm.cmd run dev --prefix client
```

Open the landing page at **http://localhost:5173**. The API listens at **http://localhost:5000** by default. The Vite development server proxies `/api` to the backend.

The backend must connect to MongoDB and validate `JWT_SECRET` before it starts listening, even if you only plan to open the demo. Once the API process is running, choose **Explore Demo** or open **http://localhost:5173/demo**. Demo endpoints are read-only and use fixed synthetic records.

`GET /api/health` returns `{"status":"ok","message":"ChainWatch API is running"}`. This handler confirms the API route is responding; it does not itself run a MongoDB query or independently prove Atlas identity/connectivity.

## API reference

All routes are prefixed with `/api`. Successful responses generally use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": "...", "message": "..." } }` and may include validation details.

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | None | Basic API response; no DB probe. |
| `GET` | `/api/auth/csrf` | None | Issues the signed CSRF token cookie and returns its token in `data.csrfToken`. |
| `POST` | `/api/auth/register` | CSRF | Register with `{ "email", "password" }`; sets the auth cookie and returns `data.user`. |
| `POST` | `/api/auth/login` | CSRF | Log in with `{ "email", "password" }`; sets the auth cookie and returns `data.user`. |
| `POST` | `/api/auth/logout` | CSRF; auth cookie not required | Clears auth and CSRF cookies. |
| `GET` | `/api/auth/me` | Auth cookie | Returns the current user's `id`, email, threshold and creation time. |
| `GET` | `/api/wallets` | Auth cookie | Lists the current user's wallets. |
| `POST` | `/api/wallets` | Auth cookie + CSRF | Add `{ "address", "label" }`; label is optional. |
| `PATCH` | `/api/wallets/:walletId` | Auth cookie + CSRF | Rename a wallet with `{ "label" }`. |
| `DELETE` | `/api/wallets/:walletId` | Auth cookie + CSRF | Remove an owned wallet and clean up transactions no longer associated with any of the user's wallets. |
| `POST` | `/api/wallets/:walletId/sync` | Auth cookie + CSRF | Manually fetch and upsert normal transactions; requires an Etherscan key. |
| `GET` | `/api/transactions` | Auth cookie | Search, filter, sort and paginate the user's transactions. |
| `GET` | `/api/dashboard/summary` | Auth cookie | Return counts, successful ETH totals, activity, time series and recent transactions. |
| `GET` | `/api/settings` | Auth cookie | Return the current user's ETH threshold. |
| `PATCH` | `/api/settings/threshold` | Auth cookie + CSRF | Update `{ "thresholdEth": "10.5" }` and recalculate flags for that user's stored transactions. |
| `GET` | `/api/demo/dashboard` | None | Read-only synthetic dashboard and demo wallets; no DB access. |
| `GET` | `/api/demo/transactions` | None | Read-only synthetic transaction list with filtering and pagination; no DB access. |

State-changing requests must include the CSRF cookie and matching `x-csrf-token` header. The frontend's `mutate()` helper first requests `/api/auth/csrf`; Axios sends cookies with `withCredentials: true`. The authentication cookie is named `chainwatch_token`, is `HttpOnly`, and is not stored in localStorage.

### Transaction filters

The authenticated transaction endpoint accepts `page`, `limit` (maximum 100), `direction` (`incoming`, `outgoing`, `internal`, `none`), `status` (`success`, `failed`, `pending`), `flagged` (`true`/`false`), `walletId`, `from`, `to`, `search`, `sortBy` (`timestamp`, `blockNumber`, `createdAt`) and `sortOrder` (`asc`, `desc`). `from` and `to` are inclusive timestamps; `search` checks hash/from/to addresses. Defaults are page 1, 25 records, newest first.

The demo endpoint accepts page/limit, direction (`incoming`, `outgoing`, `internal`), status, flag, wallet, search and date filters; it always sorts newest first. Demo records are marked with `synthetic: true` and `source: "demo"`. External Etherscan links are not offered for these records.

### Example response shapes

CSRF bootstrap:

```json
{
  "success": true,
  "data": {
    "csrfToken": "<signed-token>"
  }
}
```

Registration/login return a user object in the response body and set the signed session cookie in the response headers:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "<user-id>",
      "email": "user@example.com",
      "thresholdEth": "10"
    }
  }
}
```

Transaction list responses include `data.transactions` and `data.pagination` (`page`, `limit`, `total`, `totalPages`). Each transaction's `valueWei` is the stored decimal integer string; `valueEth` is derived for display.

## Technical design decisions

- **Cookie-based JWT session:** the API signs an HS256 JWT and sets it in an `HttpOnly`, `SameSite=Strict` cookie. JavaScript cannot read the auth token; the browser sends it with credentialed Axios requests.
- **CSRF defense:** a signed nonce token is placed in a readable CSRF cookie and returned to the frontend, which echoes it in a header for non-safe methods. The server checks cookie/header equality, signature and request origin when supplied.
- **User isolation:** authenticated handlers use the verified JWT `userId` in every wallet, transaction and settings lookup/update. Wallet IDs are checked against the owner before mutation or filtering.
- **Passwords and input:** passwords are hashed with bcryptjs (12 rounds); registration requires 10–128 characters with uppercase, lowercase and a digit. Express Validator checks route inputs, and Ethereum address normalization/validation uses ethers.
- **Central errors and rate limits:** API failures are normalized through an error handler. Registration/login are limited to 10 attempts per 15 minutes; wallet sync is limited to 5 requests per 5 minutes per process.
- **Exact ETH comparisons:** raw values are retained as decimal-string wei. `BigInt` is used for transfer thresholds, totals and formatting so exact threshold boundaries do not depend on floating-point math.
- **Threshold semantics:** a transaction is flagged only when its status is `success` and `valueWei` is strictly greater than the user's threshold converted to wei. Updating a threshold recalculates existing flags.
- **Failed and watched-to-watched transfers:** failed transfers remain visible in history/counts but are excluded from successful transfer totals and alerts. A transaction between two wallets monitored by the same user is associated with both wallet IDs and counted once in that user's transaction collection; its `internal` direction is shown separately from incoming/outgoing totals.
- **Idempotent sync:** the unique `(userId, chainId, hash)` index and upsert logic prevent repeated synchronization from creating duplicate transaction records.
- **Isolated demo:** demo routes serve deterministic records from `server/src/data/demoTransactions.js`; the demo service does not access MongoDB or the Etherscan client.

## Testing and verification

Commands from the repository root (PowerShell uses `npm.cmd`):

```powershell
npm.cmd test --prefix server -- --runInBand
npm.cmd run lint --prefix client
node --test client/src/utils/chartData.test.js
npm.cmd run build --prefix client
```

| Check run for this documentation update | Result |
|---|---|
| Backend Jest/Supertest suite | **Passed:** 5 suites, 13 tests. Database-backed suites use MongoDB Memory Server; Etherscan HTTP calls are mocked. |
| Frontend Oxlint | **Passed:** no warnings or errors. |
| Chart regression tests | **Passed:** 5 tests, including per-series tooltip values, zero-filled dates, threshold boundaries and precision-safe totals. |
| Frontend production build | **Passed:** Vite production build completed. |
| Clean dependency installation | **Passed:** `npm ci` succeeded for client and server manifests/lockfiles in an isolated temporary directory; the existing working install was not replaced. |
| Screenshots | **Reviewed:** eight local-app PNG captures are present under `docs/screenshots/`; populated screens show synthetic data. |

The backend suite exercises registration/login/logout, CSRF rejection, wallet ownership and duplicate prevention, mocked synchronization, transaction filters, dashboard totals, threshold recalculation, user isolation and deterministic demo behavior. MongoDB Memory Server is an ephemeral test database; it is not the production/Atlas database. Its MongoDB binary may need to be downloaded on a fresh machine when tests first run.

This verification did not perform a real browser login against a configured user database, access Atlas, or call Etherscan. Screenshots are actual local application captures, not generated mockups.

## AI Development Experience — Code0

CodeZero AI IDE by Frigga Labs (https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used for project architecture, MERN scaffolding, backend API development, database integration, authentication and debugging. GitHub Copilot CLI served as the underlying provider within CodeZero. GitHub Copilot Agent was subsequently used directly for frontend development, refinement, additional testing and documentation.

1. **Repository understanding and architecture.** CodeZero inspected the initial checkout, which contained `README.md` and `.gitignore`, and proposed a client/server MERN structure with routes, controllers, middleware, services and models. I checked the repository in VS Code Explorer and reviewed Git status/file structure. The project proceeded with separate `client/` and `server/` directories.
2. **Express API foundation.** CodeZero separated Express app configuration from server startup, added `GET /api/health`, and wrote a Supertest check. I ran the health test and opened `http://localhost:5000/api/health` in Chrome; I observed `{"status":"ok","message":"ChainWatch API is running"}`. That confirmed the HTTP route responded, not database connectivity.
3. **React scaffolding.** CodeZero initialized the Vite React client, styling and an initial ChainWatch landing page. I started it with `npm.cmd` while the backend was running and checked the rendered ChainWatch heading, description and dashboard action in Chrome. This established the initial frontend before the later dashboard implementation.
4. **Backend and database integration.** CodeZero assisted with Mongoose models, authentication, wallet operations, synchronization, dashboard aggregation and isolated demo endpoints. I configured the restricted database user and local environment privately, checked the staging list and verified `server/.env` was ignored. The automated test database and mocked provider workflows were exercised by coding agents; those automated checks are not described as my manual verification. The resulting app has user-scoped data and read-only demo routes.
5. **Jest/MongoDB driver debugging.** The isolated Jest connection reported “Missing required sub-document 'driver' in the client metadata document.” CodeZero-assisted research identified MongoDB driver issue NODE-7832; a test-only `runtimeAdapters: { os: require('os') }` option was used for the MongoDB Memory Server connection. CodeZero later reported 11 backend tests passing, and subsequent regression coverage raised the suite to 13. In this submission-preparation run, the current 13-test suite also passed against its isolated test setup. This does not establish a live Atlas connection.

The later UI refinement included testing the chart tooltip against each series' own ETH value; the regression test for the original incoming/outgoing mismatch is in `client/src/utils/chartData.test.js`.

## Known limitations

- Synchronization is user-triggered; there is no scheduler or claim of real-time monitoring.
- Live synchronization uses Etherscan V2's normal-transaction list (`txlist`). It requires a server-side API key and was not verified against the live external service. Automated sync tests use mocked responses. The `internal` direction means a transfer between two monitored wallets; the live integration does not request Etherscan's separate internal-transaction feed.
- A successful real-account browser login was not independently verified for this submission. Automated authentication tests passed against an ephemeral database.
- Remote MongoDB Atlas connectivity and the identity/configuration of any remote database were not independently verified in this documentation run. The basic health response alone is not a DB readiness check.
- Demo addresses and transactions are synthetic and fixed to November 20–December 19, 2026. They are isolated from account data and live blockchain requests.
- A threshold alert indicates only that a successful amount exceeded a configured value. It is not a fraud verdict.
- The application has no hosted deployment or configured CI status badge.
- The backend dependency audit reports two high-severity advisories in the production dependency tree (through `ws` pulled in by `ethers`); the suggested automatic remediation requires a breaking major-version downgrade. This documentation/screenshot change does not alter dependencies. Reassess the dependency path before production use.

## Possible future work

These are ideas, not implemented features:

- Add scheduled synchronization with per-provider backoff and observable job status.
- Support additional chain data such as Etherscan internal transactions and token transfers.
- Add user-configurable notification delivery for threshold matches.
- Add a readiness endpoint that reports database state separately from basic process health.
- Reassess and update the audited dependency path with compatibility tests.

## Author

**Vedant Jagdish Khairnar**<br>
Computer Engineering · Savitribai Phule Pune University<br>
[GitHub: vedant-4747](https://github.com/vedant-4747)
