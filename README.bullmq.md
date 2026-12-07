# Optional BullMQ adapter

Register `module.exports = require('@backkit/bull/bullmq')` in `services/bullmq.js`. Add queue workers under `res/bullmq/` and register each with `bullmq.worker(queueName, async job => result)`. Start the service with `ENTRYPOINT=bullmq`. Producers inject the same service and call `bullmq.getQueue(queueName).add(jobName, data, options)`.

Set `connection`, `prefix`, and per-queue `queues.<name>.concurrency` in `config/bullmq.yml`. The adapter uses `backkit-bullmq` as its default Redis prefix. Existing Bull consumers can continue to use `@backkit/bull`.

Before moving production traffic, drain active and waiting Bull jobs, inventory retained and scheduled jobs, and recreate recurring schedules in BullMQ with stable IDs. Switch producers after the BullMQ workers are available. Keep the two Redis prefixes separate, and reconcile jobs accepted during a cutover before switching back.
