# Rate Limiting (Token Bucket) — Node/Express

This repository provides a minimal starting point for **server-level rate limiting** in a Node.js + Express application.

It is intended to be expanded toward production-grade patterns (e.g., Redis-backed and distributed rate limiting). In the current snapshot, the only fully implemented limiter is a simple **in-memory Token Bucket** middleware.

> Note: The items listed below in the task statement (Redis, distributed, Lua scripts, route-specific limiting) are **not present in the current code snapshot**—they’re described as planned/expected extensions based on the repo’s stated goals.

---

## What’s implemented right now

### 1) Basic in-memory Rate Limiter (Token Bucket)

**File:** `rate-limiter/tokenBucket.js`

- Uses a **token bucket** per client IP (`req.ip`).
- Stores bucket state in an in-memory `Map`, so tokens reset when the server restarts.
- Parameters currently hard-coded:
  - `MAX_TOKENS = 5`
  - `REFILL_TIME = 60 * 1000` (1 minute)

#### How it works

1. **Identify client**: `const ip = req.ip;`
2. **Create bucket if missing**: initializes tokens to `MAX_TOKENS`.
3. **Refill logic**:
   - If `now - lastRefill > REFILL_TIME`, tokens reset back to `MAX_TOKENS` and `lastRefill` updates.
4. **Enforce limit**:
   - If `bucket.token <= 0`, the middleware returns **HTTP 429**.
   - Response includes:
     - `success: false`
     - `message: "Too many requests."`
     - `retryAfter: "<seconds> mins"` (computed from time remaining)
5. **Consume token and continue**:
   - On allowed requests, `bucket.token--` and `next()` is called.

#### Example 429 response

```json
{
  "success": false,
  "message": "Too many requests.",
  "retryAfter": "1 mins"
}
```

---

## Server wiring

**File:** `index.js`

- Sets up an Express app.
- Loads `dotenv` configuration.
- Mounts the rate limiter middleware globally:

```js
app.use(tokenBucket);
```

Because it’s mounted with `app.use(...)`, it affects all routes defined after it (including `GET /` and `GET /rate-limit`).

#### Routes included

- `GET /` → `Server is LIVE!`
- `GET /rate-limit` → returns JSON `{ status: true, message: 'API Working !' }`

---

## Project structure

```text
.
├─ index.js
├─ package.json
├─ config.json
├─ README.md
├─ rate-limiter/
│  └─ tokenBucket.js
└─ routes/
```

### Important directories
- `rate-limiter/`: contains limiter middleware.
- `routes/`: present in the repo, but no route files were detected in this snapshot.

---

## How to run

### 1) Install dependencies

```bash
npm install
```

### 2) Start the server

```bash
npm start
```

The server listens on:
- `process.env.PORT` if defined, otherwise `3000`.

---

## Quick testing (curl)

1. Call a route repeatedly to trigger the limiter.

```bash
curl http://localhost:3000/rate-limit
```

After ~5 requests per minute (per IP), you should start receiving **429**.

2. Check the server is alive:

```bash
curl http://localhost:3000/
```

---

## Planned / expected production enhancements (not in this snapshot)

Based on the repository’s stated goal, the following approaches are commonly used for production-grade rate limiting, but **they are not implemented in the code shown here**:

1. **Redis Based Rate Limiter**
   - Enables rate limiting across multiple server instances.
   - Token state persists outside the process.

2. **Distributed Rate Limiting**
   - Coordination between instances for consistent throttling.

3. **Atomic Redis Lua Script Rate Limiter**
   - Ensures multi-step token updates happen atomically in Redis.
   - Prevents race conditions under concurrency.

4. **Route-Specific Rate Limiting**
   - Applying different limits per endpoint (e.g., stricter limits on costly routes).

When those are added, the README can be updated to document their configuration and usage patterns.

---

## Limitations of the current implementation

- **In-memory only** (`Map`): limits reset on server restart.
- **Single-instance**: if you run multiple Node processes/containers, each has its own buckets.
- **Keyed by `req.ip`**: behavior depends on proxy settings (`app.set('trust proxy', ...)`) in real deployments.

---

## License

MIT (or see `package.json` license field if you update it).
