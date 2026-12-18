import rateLimit from 'express-rate-limit';

// Per-user AI usage limits. AI calls cost money and compute, and sign-up is open,
// so each signed-in account gets a fixed allowance per hour and per day.
//
// Use AFTER requireAuth: the counter key is the authenticated user's id.
// Counters live in this process; with N replicas a user can reach up to N times
// the limit. The hard spending cap is enforced downstream by the AI gateway.

export const AI_USER_LIMIT_PER_HOUR =
  parseInt(process.env.AI_USER_LIMIT_PER_HOUR, 10) || 20;
export const AI_USER_LIMIT_PER_DAY =
  parseInt(process.env.AI_USER_LIMIT_PER_DAY, 10) || 60;

const userKey = (req) => `user:${String(req.user?._id ?? req.user?.id ?? 'anonymous')}`;

const makeLimiter = (windowMs, limit, label) => rateLimit({
  windowMs,
  limit,
  keyGenerator: userKey,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    const resetTime = req.rateLimit?.resetTime;
    const minutes = resetTime
      ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 60000))
      : null;
    res.status(options.statusCode).json({
      error: 'AI usage limit reached',
      message: `AI usage limit reached (${limit} per ${label}).${minutes ? ` Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` : ''}`,
      code: 'AI_RATE_LIMITED',
      window: label,
    });
  },
});

// Hour first: a request refused by the hourly limit does not use up a daily slot.
export const aiUsageLimit = [
  makeLimiter(60 * 60 * 1000, AI_USER_LIMIT_PER_HOUR, 'hour'),
  makeLimiter(24 * 60 * 60 * 1000, AI_USER_LIMIT_PER_DAY, 'day'),
];
