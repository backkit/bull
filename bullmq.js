const {Queue, Worker} = require('bullmq');

class BullMQService {
  constructor({appdir, logger, config}) {
    this.appdir = appdir;
    this.logger = logger;
    this.config = config.get('bullmq') || {};
    this.processors = new Map();
    this.queues = new Map();
    this.workers = new Map();
  }

  options(name) {
    const settings = this.config.queues?.[name] || {};
    return {
      prefix: this.config.prefix || 'backkit-bullmq',
      connection: {host: '127.0.0.1', port: 6379, ...this.config.connection, ...settings.connection}
    };
  }

  worker(name, process) {
    this.processors.set(name, process);
    return this;
  }

  getQueue(name) {
    if (!this.queues.has(name)) {
      const queue = new Queue(name, this.options(name));
      queue.on('error', error => this.logger.error(error.message));
      this.queues.set(name, queue);
    }
    return this.queues.get(name);
  }

  async run() {
    await Promise.all([...this.processors].map(async ([name, process]) => {
      if (!this.workers.has(name)) {
        const worker = new Worker(name, process, {
          ...this.options(name),
          concurrency: this.config.queues?.[name]?.concurrency ?? 1
        });
        worker.on('error', error => this.logger.error(error.message));
        this.workers.set(name, worker);
      }
      await this.workers.get(name).waitUntilReady();
    }));
  }

  async stop() {
    const results = await Promise.allSettled([...this.workers.values(), ...this.queues.values()]
      .map(resource => resource.close()));
    this.workers.clear();
    this.queues.clear();
    const failures = results.filter(result => result.status === 'rejected');
    if (failures.length) {
      throw new AggregateError(failures.map(result => result.reason), 'BullMQ shutdown failed');
    }
  }

  register() {
    return `${this.appdir}/res/bullmq/*.js`;
  }
}
module.exports = BullMQService;
