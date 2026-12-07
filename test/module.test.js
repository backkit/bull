const assert = require('node:assert/strict');
const test = require('node:test');

test('normalizes numeric Redis ports', () => {
  const service = new (require('..'))({config: {get: () => ({test: {queue: {redis: 6380}}})}});
  assert.equal(service.getQueueConfig('test').redis.redis.port, 6380);
});

test('consumer scaffold generates a loadable worker resource', t => {
  const fs = require('node:fs');
  const path = require('node:path');
  const {execFileSync} = require('node:child_process');
  const dir = fs.mkdtempSync('/tmp/backkit-bull-');
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  execFileSync(process.execPath, ['configure.js'], {
    cwd: path.join(__dirname, '..'),
    env: {...process.env, INIT_CWD: dir, NO_INTERACTIVE: 'true', NO_AUTOCONF: ''}
  });
  const resource = require(path.join(dir, 'res', 'bull', 'default.js'));
  let name;
  resource({bull: {worker(queue) { name = queue; }}});
  assert.equal(name, 'default');
});
