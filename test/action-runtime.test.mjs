import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = name => readFileSync(new URL('../.github/workflows/' + name + '.yml', import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('Node setup stays consistent across jobs without implicit cache access', () => {
  const pins = new Set();
  for (const name of ['bot-ci', 'heaven-autoupdate-policy', 'register-commands']) {
    const steps = workflow(name).split('uses: actions/setup-node@').slice(1);
    assert.ok(steps.length, name);
    for (const step of steps) {
      const pin = step.split(/\s/, 1)[0];
      assert.match(pin, /^[a-f0-9]{40}$/, name);
      pins.add(pin);
      const inputs = step.split('\n      - ')[0];
      assert.ok(inputs.includes("node-version: '24.17.0'"), name);
      assert.match(inputs, /^ +package-manager-cache: false$/m, name);
    }
  }
  assert.equal(pins.size, 1);
});

test('workflow maintenance alone cannot register live Discord commands', () => {
  const text = workflow('register-commands');
  const push = text.split('  push:\n')[1].split('  workflow_dispatch:\n')[0];
  assert.match(push, /^    branches: \[main\]\n    paths:\n/);
  assert.deepEqual(push.trim().split('\n').slice(2).map(line => line.trim()), [
    "- 'scripts/register-commands.mjs'", "- 'src/commands.mjs'", "- 'src/config.mjs'", "- 'package.json'"
  ]);
  assert.ok(text.includes('  workflow_dispatch:\n'));
  assert.ok(text.includes("github.ref == 'refs/heads/main'"));
});
