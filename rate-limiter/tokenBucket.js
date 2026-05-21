const buckets = new Map();
const MAX_TOKENS = 5;
const REFILL_TIME = 60 * 1000;

const tockenBucket = (req, res, next) => {
  const ip = req.ip;

  //if user bucket not exsist
  if (!buckets.has(ip)) {
    buckets.set(ip, {
      token: MAX_TOKENS,
      lastRefill: REFILL_TIME,
    });
  }

  const bucket = buckets.get(ip);
  const now = Date.now();

  const timePassed = now - bucket.lastRefill;

  //conditions ------------
  // Refill tokens after 1 minute
  if (timePassed > REFILL_TIME) {
    bucket.token = MAX_TOKENS;
    bucket.lastRefill = now;
  }

  // Calculate remaining time
  const nextRefillTime = bucket.lastRefill + REFILL_TIME;

  const timeLeft = Math.max(0, nextRefillTime - now);

  const secondsLeft = Math.ceil(timeLeft / 1000);

  // No tokens left
  if (bucket.token <= 0) {
    return res.status(429).json({
      success: false,
      message: "Too many requests.",
      retryAfter: `${secondsLeft} mins`,
    });
  }

  //conditions ------------

  bucket.token--;

  console.log(`IP: ${ip} | Tokens Left: ${bucket.token}`);
  next();
};

module.exports = tockenBucket;
