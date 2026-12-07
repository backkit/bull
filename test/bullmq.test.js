const assert = require('node:assert/strict');
const test = require('node:test');
const BullMQ = require('../bullmq');

test('uses a distinct key prefix and resolves connection settings', () => {
  const bullmq = new BullMQ({appdir: '/tmp', config: {get: () => ({
    connection: {db: 2}, queues: {mail: {connection: {port: 6380}}}
  })}});
  assert.deepEqual(bullmq.options('mail'), {
    prefix: 'backkit-bullmq', connection: {host: '127.0.0.1', port: 6380, db: 2}
  });
  assert.equal(bullmq.register(), '/tmp/res/bullmq/*.js');
});

test('processes a job and shuts down against Redis', {
  skip: !process.env.BACKKIT_TEST_REDIS_PORT, timeout: 15000
}, async () => {
  const {randomUUID} = require('node:crypto');
  const {QueueEvents} = require('bullmq');
  const name = 'integration-' + randomUUID();
  const bullmq = new BullMQ({
    config: {get: () => ({connection: {port: Number(process.env.BACKKIT_TEST_REDIS_PORT), db: 13}})},
    logger: console
  });
  const events = new QueueEvents(name, bullmq.options(name));
  const queue = bullmq.getQueue(name);
  try {
    await events.waitUntilReady();
    bullmq.worker(name, job => job.data.value * 2);
    await bullmq.run();
    const job = await queue.add('double', {value: 21});
    assert.equal(await job.waitUntilFinished(events, 5000), 42);
    await job.remove();
  } finally {
    await events.close();
    try {
      await bullmq.workers.get(name)?.close();
      await queue.obliterate();
    } finally {
      await bullmq.stop();
    }
  }
});
