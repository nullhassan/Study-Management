import test from 'node:test';
import assert from 'node:assert/strict';
import { subscribeToAppDataChanges, emitAppDataChanged } from '../src/utils/realtime.ts';

test('app data refresh subscribers are notified and can unsubscribe', () => {
  let count = 0;
  const unsubscribe = subscribeToAppDataChanges(() => {
    count += 1;
  });

  emitAppDataChanged();
  emitAppDataChanged();

  unsubscribe();
  emitAppDataChanged();

  assert.equal(count, 2);
});
