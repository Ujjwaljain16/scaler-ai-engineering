import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemory } from '../week-3/01-memory-enabled-tutor/memory.js';
import { createWeek3App } from '../week-3/src/app.js';
import { serve } from './helpers.js';
import { createQueue } from '../shared/queue.js';
test('01: stateless/array/map traces expose shared-array risk and isolated Map history', async () => {
  for (const mode of ['stateless', 'array', 'map']) {
    const inputs = [];
    const storage = createMemory(mode);
    const server = await serve(
      createWeek3App({
        mode,
        storage,
        ai: async (messages) => {
          inputs.push(structuredClone(messages));
          return 'Synthetic tutor example';
        },
      }),
    );
    try {
      await server.request('/api/tutor/chat', 'POST', {
        conversationId: 'A',
        prompt: 'I prefer JavaScript',
      });
      await server.request('/api/tutor/chat', 'POST', {
        conversationId: 'B',
        prompt: 'I prefer Python',
      });
      assert.equal(inputs[1].length, mode === 'array' ? 4 : 2);
      await server.request('/api/tutor/chat', 'POST', {
        conversationId: 'A',
        prompt: 'Simplify the previous example',
      });
      assert.equal(inputs[2].length, mode === 'stateless' ? 2 : mode === 'array' ? 6 : 4);
      assert.equal(
        inputs[2].filter((m) => m.content === 'Simplify the previous example').length,
        1,
      );
      if (mode === 'map') assert.equal(inputs[2][2].role, 'assistant');
      console.log(JSON.stringify({ mode, syntheticModelInputs: inputs }));
    } finally {
      await server.close();
    }
  }
});
test('01: clear A preserves B; a fresh service has no RAM history', async () => {
  const storage = createMemory();
  await storage.append('A', 'JavaScript', 'JS example');
  await storage.append('B', 'Python', 'Python example');
  await storage.clear('A');
  assert.deepEqual(await storage.read('A'), []);
  assert.equal((await storage.read('B')).length, 2);
  assert.deepEqual(await createMemory().read('B'), []);
});
test('01: failed and empty answers preserve successful history; invalid input never calls model', async () => {
  const storage = createMemory();
  await storage.append('A', 'hello', 'hi');
  let calls = 0;
  const server = await serve(
    createWeek3App({
      storage,
      ai: async () => {
        calls++;
        return '';
      },
    }),
  );
  try {
    for (const body of [
      { prompt: 'x' },
      { conversationId: 'bad id', prompt: 'x' },
      { conversationId: 'A', prompt: ' ' },
    ])
      await server.request('/api/tutor/chat', 'POST', body, 400);
    assert.equal(calls, 0);
    await server.request('/api/tutor/chat', 'POST', { conversationId: 'A', prompt: 'next' }, 502);
    assert.equal((await storage.read('A')).length, 2);
    await server.request('/api/tutor/conversations/A', 'DELETE', undefined, 204);
    assert.deepEqual(await storage.read('A'), []);
  } finally {
    await server.close();
  }
});
test('01: concurrent same-ID turns see the preceding completed turn', async () => {
  const inputs = [];
  const server = await serve(
    createWeek3App({
      storage: createMemory(),
      ai: async (m) => {
        inputs.push(m);
        await new Promise((r) => setTimeout(r, 10));
        return 'ok';
      },
    }),
  );
  try {
    await Promise.all([
      server.request('/api/tutor/chat', 'POST', { conversationId: 'A', prompt: 'one' }),
      server.request('/api/tutor/chat', 'POST', { conversationId: 'A', prompt: 'two' }),
    ]);
    assert.deepEqual(
      inputs.map((m) => m.length),
      [2, 4],
    );
  } finally {
    await server.close();
  }
});
test('01: provider exceptions return 502; failed queue entries do not block later turns', async () => {
  const queue = createQueue();
  await assert.rejects(
    queue('A', () => {
      throw Error('failure');
    }),
  );
  assert.equal(await queue('A', () => 42), 42);
  const server = await serve(
    createWeek3App({
      storage: createMemory(),
      ai: async () => {
        throw Error('private provider detail');
      },
    }),
  );
  try {
    const response = await server.request(
      '/api/tutor/chat',
      'POST',
      { conversationId: 'A', prompt: 'hello' },
      502,
    );
    assert.ok(!response.error.includes('private'));
  } finally {
    await server.close();
  }
});
