import * as chai from 'chai';

import { isProbeRequest } from '../utils/sentry.js';

const { expect } = chai;

describe('isProbeRequest', () => {
  it('ignores the Kubernetes liveness and readiness probe paths', () => {
    expect(isProbeRequest('/health')).to.equal(true);
    expect(isProbeRequest('/health/ready')).to.equal(true);
    expect(isProbeRequest('/health?verbose=1')).to.equal(true);
  });

  it('ignores the Prometheus scrape path', () => {
    expect(isProbeRequest('/metrics')).to.equal(true);
  });

  it('keeps real application requests', () => {
    expect(isProbeRequest('/students')).to.equal(false);
    expect(isProbeRequest('/')).to.equal(false);
  });

  it('does not match paths that merely start with the same letters', () => {
    expect(isProbeRequest('/healthcare')).to.equal(false);
    expect(isProbeRequest('/metricsdata')).to.equal(false);
  });

  it('treats a missing path as a real request', () => {
    expect(isProbeRequest(undefined)).to.equal(false);
  });
});
