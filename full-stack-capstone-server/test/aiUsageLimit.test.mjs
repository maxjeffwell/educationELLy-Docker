import { expect } from 'chai';
import express from 'express';
import request from 'supertest';

describe('per-user AI usage limit (REST)', () => {
  let app;

  before(async () => {
    process.env.AI_USER_LIMIT_PER_HOUR = '3';
    process.env.AI_USER_LIMIT_PER_DAY = '5';
    const { aiUsageLimit } = await import('../middleware/aiUsageLimit.js?limits=3-5');
    app = express();
    // stand-in for requireAuth: the user id comes from a header in this test only
    app.use((req, res, next) => { req.user = { _id: req.get('x-test-user') }; next(); });
    app.post('/api/ai/chat', aiUsageLimit, (req, res) => res.json({ ok: true }));
  });

  it('allows a user up to the hourly limit, then answers 429 with a clear message', async () => {
    const codes = [];
    let last;
    for (let i = 0; i < 5; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      last = await request(app).post('/api/ai/chat').set('x-test-user', 'user-a');
      codes.push(last.status);
    }
    expect(codes).to.deep.equal([200, 200, 200, 429, 429]);
    expect(last.body.code).to.equal('AI_RATE_LIMITED');
    expect(last.body.message).to.match(/AI usage limit reached \(3 per hour\)/);
  });

  it('counts each user separately, whatever the IP', async () => {
    const res = await request(app).post('/api/ai/chat').set('x-test-user', 'user-b');
    expect(res.status).to.equal(200);
  });
});
