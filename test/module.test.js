const assert = require('node:assert/strict');
const test = require('node:test');

test('normalizes numeric Redis ports', () => {
  const service = new (require('..'))({config: {get: () => ({test: {queue: {redis: 6380}}})}});
  assert.equal(service.getQueueConfig('test').redis.redis.port, 6380);
});
