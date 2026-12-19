# chainwatch
Ethereum wallet monitoring and transaction anomaly detection dashboard built using the MERN stack.

## Local setup

Requirements: Node.js/npm and a reachable MongoDB instance for authenticated wallet features.

Install the locked dependencies from the repository root:

```sh
npm ci --prefix server
npm ci --prefix client
```

In PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.

Create the server's local environment file from the template:

```sh
cp server/.env.example server/.env
```

In PowerShell, use `Copy-Item server\.env.example server\.env`. Set `MONGO_URI` to your local MongoDB instance and `JWT_SECRET` to a unique secret of at least 32 characters. `ETHERSCAN_API_KEY` is only needed to synchronize a wallet; the read-only demo API uses synthetic data and does not call Etherscan. Do not commit `.env` files.

Start the API and frontend in separate terminals:

```sh
npm run dev --prefix server
npm run dev --prefix client
```

The Vite development server proxies `/api` to `http://localhost:5000`. For another API origin, set the optional `VITE_API_URL` in `client/.env` using `client/.env.example` as a template. Demo endpoints are read-only and do not require an account or blockchain credentials, but starting the full API process still requires its configured MongoDB URI and JWT secret.

Run checks from the repository root:

```sh
npm test --prefix server
npm run lint --prefix client
npm run build --prefix client
node --test client/src/utils/chartData.test.js
```
