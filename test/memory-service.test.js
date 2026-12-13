// This file runs using Node alone: no Express, provider or database imports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemory } from '../week-3/01-memory-enabled-tutor/memory.js';

test('memory-service bonus: stateless never retains a pair', async () => {
  const memory = createMemory('stateless');
  await memory.append('A', 'one', 'two');
  assert.deepEqual(await memory.read('A'), []);
});
test('memory-service bonus: Array deliberately shares history', async () => {
  const memory = createMemory('array');
  await memory.append('A', 'Synthetic JavaScript', 'Example');
  assert.deepEqual(await memory.read('A'), await memory.read('B'));
});
test('memory-service bonus: Map isolates IDs and retains both roles in order', async () => {
  const memory = createMemory();
  await memory.append('A', 'JS', 'JS example');
  await memory.append('B', 'Python', 'Python example');
  assert.deepEqual(await memory.read('A'), [
    { role: 'user', content: 'JS' },
    { role: 'assistant', content: 'JS example' },
  ]);
  assert.equal((await memory.read('B'))[0].content, 'Python');
});
test('memory-service bonus: reads cannot mutate stored history', async () => {
  const memory = createMemory();
  await memory.append('A', 'question', 'answer');
  const history = await memory.read('A');
  history[0].content = 'modified';
  assert.equal((await memory.read('A'))[0].content, 'question');
});
test('memory-service bonus: clear is isolated; a new service has empty RAM', async () => {
  const memory = createMemory();
  await memory.append('A', 'a', 'a');
  await memory.append('B', 'b', 'b');
  await memory.clear('A');
  assert.deepEqual(await memory.read('A'), []);
  assert.equal((await memory.read('B')).length, 2);
  assert.deepEqual(await createMemory().read('B'), []);
});
