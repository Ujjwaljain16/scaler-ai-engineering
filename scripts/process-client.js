import { fork } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';

// Starts the real production entrypoint in a separate operating-system process.
export async function startTutorProcess(env, mode, mongoUri) {
  const child = fork('week-3/src/server.js', [], {
    env: { ...process.env, ...env, MEMORY_MODE: mode, MONGODB_URI: mongoUri, PORT: '0' },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    windowsHide: true,
  });
  let ready;
  try {
    ready = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('Tutor process startup timed out'));
      }, 15000);
      child.once('error', () => {
        clearTimeout(timer);
        reject(new Error('Tutor process failed to start'));
      });
      child.once('exit', () => {
        clearTimeout(timer);
        reject(new Error('Tutor process exited before readiness'));
      });
      child.once('message', (message) => {
        clearTimeout(timer);
        resolve(message);
      });
    });
  } catch (error) {
    child.kill();
    throw error;
  }
  assert.equal(ready.type, 'ready');
  return {
    base: `http://127.0.0.1:${ready.port}`,
    pid: ready.pid,
    mode,
    async request(path, method = 'GET', body, expected = 200) {
      const response = await fetch(`http://127.0.0.1:${ready.port}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(70000),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const data = response.status === 204 ? null : await response.json();
      assert.equal(response.status, expected, JSON.stringify(data));
      return data;
    },
    async close() {
      if (child.exitCode !== null || child.signalCode !== null) return;
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    },
  };
}
