import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
mkdirSync('docs/evidence', { recursive: true });
const checks = [
  [
    'backend-tests',
    [
      '--test',
      '--test-reporter=tap',
      'test/database.test.js',
      'test/memory.test.js',
      'test/memory-service.test.js',
    ],
  ],
  ['browser-tests', ['node_modules/@playwright/test/cli.js', 'test']],
  ['build-week2', ['node_modules/vite/bin/vite.js', 'build', 'week-2']],
  ['build-week3', ['node_modules/vite/bin/vite.js', 'build', 'week-3']],
];
for (const [name, args] of checks) {
  const result = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    env: { ...process.env, MONGOMS_DOWNLOAD_DIR: resolve('.cache/mongodb') },
    timeout: 180000,
  });
  const output = (result.stdout || '') + (result.stderr || '');
  writeFileSync(`docs/evidence/${name}.txt`, output);
  console.log(`${name}: ${result.status === 0 ? 'PASS' : 'FAIL'}`);
  if (result.status !== 0) {
    console.log(output);
    process.exitCode = 1;
    break;
  }
}
