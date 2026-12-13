import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { parse } from 'dotenv';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createServer } from 'vite';
import { chromium, expect } from '@playwright/test';
import { createAI } from '../shared/ai.js';
import { createWeek2App } from '../week-2/src/app.js';
import { createWeek3App } from '../week-3/src/app.js';
import { createMemory } from '../week-3/01-memory-enabled-tutor/memory.js';
import { createMongoStorage } from '../week-3/03-persistent-conversation-memory/storage.js';
import { StudyPlan } from '../week-2/src/models.js';
import { seed } from '../week-2/scripts/seed-data.js';

// Genuine browser captures using real Gemini and an isolated synthetic MongoDB.
const output = 'docs/evidence/screenshots';
const resources = [],
  exchanges = [];
let mongo, browser;
async function startUI(root, app, port) {
  const api = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => api.once('listening', resolve));
  resources.push(
    () =>
      new Promise((resolve) => {
        api.close(resolve);
        api.closeAllConnections();
      }),
  );
  const vite = await createServer({
    root,
    server: {
      host: '127.0.0.1',
      port,
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${api.address().port}` },
    },
  });
  await vite.listen();
  resources.push(() => vite.close());
  return `http://127.0.0.1:${port}`;
}
try {
  await mkdir(output, { recursive: true });
  const env = { ...parse(await readFile('.env')), ...process.env };
  const ai = createAI(env);
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await StudyPlan.init();
  await seed();
  const study = await startUI('week-2', createWeek2App({ ai }), 5272);
  const map = await startUI('week-3', createWeek3App({ ai, storage: createMemory() }), 5273);
  const persistent = await startUI(
    'week-3',
    createWeek3App({ ai, storage: createMongoStorage(), mode: 'mongo' }),
    5274,
  );
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  page.setDefaultTimeout(70000);
  const captures = [];
  page.on('response', (response) => {
    if (!new URL(response.url()).pathname.startsWith('/api/')) return;
    captures.push(
      (async () => {
        let data = null;
        try {
          data = await response.json();
        } catch {}
        const req = response.request();
        exchanges.push({
          method: req.method(),
          path: new URL(req.url()).pathname,
          request: req.postData() ? JSON.parse(req.postData()) : null,
          status: response.status(),
          response: data,
        });
      })(),
    );
  });
  const screenshot = async (name) => {
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
    console.log(`Captured ${name}`);
  };
  await page.goto(study);
  await page
    .getByRole('combobox', { name: 'Saved goal' })
    .selectOption({ label: 'React foundations (synthetic)' });
  await page.getByRole('button', { name: 'Preview plan', exact: true }).click();
  await expect(page.getByLabel('Editable preview')).toBeEnabled();
  await screenshot('week2-study-preview');
  await page.getByRole('button', { name: 'Confirm and save draft' }).click();
  await expect(page.locator('section').last().locator('article')).toHaveCount(1);
  await screenshot('week2-study-saved');

  await page.getByRole('button', { name: 'Interview practice', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Saved profile' })
    .selectOption({ label: 'Frontend Developer · Advanced' });
  await page.getByLabel('Interview rubric').selectOption('coding');
  await page.getByLabel('Question count').fill('2');
  await page.getByRole('button', { name: 'Generate and save questions' }).click();
  await expect(page.locator('pre').first()).not.toHaveText('');
  await page
    .getByLabel('Question', { exact: true })
    .fill('Implement a counter factory and discuss its complexity.');
  await page
    .getByLabel('Your answer')
    .fill(
      'function counter(){let n=0;return ()=>++n;} Each call takes O(1) time; state is O(1) per instance. Test two independent counters and repeated calls.',
    );
  await page.getByRole('button', { name: 'Evaluate and save' }).click();
  await expect(page.getByText('coding rubric', { exact: true })).toBeVisible();
  await screenshot('week2-interview-coding');

  await page.getByRole('button', { name: 'Project reviews', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Submission', exact: true })
    .selectOption({ label: 'Synthetic task API · pending' });
  await page.getByRole('button', { name: 'Generate new draft' }).click();
  await expect(page.getByLabel('Edit feedback before approval')).toBeVisible();
  await page
    .getByLabel('Edit feedback before approval')
    .fill(
      'Instructor-approved: the supplied excerpt checks empty titles. Add type validation and request/response tests. No execution was verified.',
    );
  await page.getByRole('button', { name: 'Approve feedback', exact: true }).click();
  await expect(page.getByText('approved', { exact: true })).toBeVisible();
  await screenshot('week2-project-approval');

  await page.goto(map);
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  async function send(prompt, count) {
    await page.getByLabel('Your message').fill(prompt);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.locator('.message')).toHaveCount(count);
    await expect(page.getByLabel('Your message')).toHaveValue('');
  }
  await send('My preferred language is JavaScript. Explain closures in three short sentences.', 2);
  await send('Which language do I prefer? Give one tiny example.', 4);
  await screenshot('week3-memory-tutor');
  await page.getByRole('button', { name: '+ New chat' }).click();
  await send('My preferred language is Python. Give a tiny list comprehension example.', 2);
  await screenshot('week3-multi-chat');

  await page.goto(persistent);
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await send('My preferred language is JavaScript. Explain const in two sentences.', 2);
  await page.reload();
  await expect(page.locator('.message')).toHaveCount(2);
  await screenshot('week3-persistent-history');
  await Promise.allSettled(captures);
  await writeFile(
    `${output}/requests.json`,
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        provider: 'real Gemini via LangChain',
        model: env.GEMINI_MODEL,
        data: 'synthetic; ephemeral real MongoDB',
        exchanges,
      },
      null,
      2,
    ),
  );
} finally {
  if (browser) await browser.close();
  for (const close of resources.reverse()) await close();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}
