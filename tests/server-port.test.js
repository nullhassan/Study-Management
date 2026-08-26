import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePort, getPortInUseMessage } from '../src/utils/runtime.js';

test('resolvePort defaults to 3000', () => {
  assert.equal(resolvePort(), 3000);
});

test('resolvePort accepts valid custom ports', () => {
  assert.equal(resolvePort('4000'), 4000);
  assert.equal(resolvePort(5000), 5000);
});

test('resolvePort ignores invalid values and falls back to 3000', () => {
  assert.equal(resolvePort('abc'), 3000);
  assert.equal(resolvePort('-1'), 3000);
  assert.equal(resolvePort('70000'), 3000);
});

test('port in use message is descriptive', () => {
  assert.match(getPortInUseMessage(3000), /3000/);
  assert.match(getPortInUseMessage(3000), /already in use/i);
});
