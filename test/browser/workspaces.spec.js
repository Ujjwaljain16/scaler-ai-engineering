import { test as base, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    const exchanges = [],
      pending = [];
    page.on('response', (response) => {
      if (!new URL(response.url()).pathname.startsWith('/api/')) return;
      const request = response.request();
      pending.push(
        (async () => {
          let body = null;
          try {
            body = await response.json();
          } catch {}
          exchanges.push({
            method: request.method(),
            path: new URL(request.url()).pathname,
            request: request.postData() ? JSON.parse(request.postData()) : null,
            status: response.status(),
            response: body,
          });
        })(),
      );
    });
    await use(page);
    await Promise.allSettled(pending);
    await mkdir('docs/evidence/browser', { recursive: true });
    const name = testInfo.title.replace(/[^a-zA-Z0-9]+/g, '-');
    await writeFile(
      `docs/evidence/browser/${name}.json`,
      JSON.stringify(
        {
          scenario: testInfo.title,
          status: testInfo.status,
          adapter: 'controlled model double; real Express and MongoDB',
          exchanges,
        },
        null,
        2,
      ),
    );
  },
});
test('week3/03: Mongo history reopens after browser refresh and isolates new chats', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5174');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await page.getByLabel('Your message').fill('Persistent synthetic browser chat');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('.message')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.message')).toHaveCount(2);
  await expect(
    page.getByRole('heading', { name: 'Persistent synthetic browser chat' }),
  ).toBeVisible();
  await page.getByRole('button', { name: '+ New chat' }).click();
  await expect(page.locator('.message')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Persistent synthetic browser chat', exact: true })
    .click();
  await expect(page.locator('.message')).toHaveCount(2);
  await page.screenshot({
    path: 'test-results/screenshots/week3-mongo-browser.png',
    fullPage: true,
  });
});
test('week3/02: stable UUID per chat, New Chat, switching and loading guard', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/tutor/chat')) sent.push(r.postDataJSON());
  });
  await page.goto('http://127.0.0.1:5173');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  for (const prompt of ['I prefer JavaScript', 'Simplify the previous example']) {
    await page.getByLabel('Your message').fill(prompt);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('button', { name: '+ New chat' })).toBeDisabled();
    await expect(page.getByLabel('Your message')).toHaveValue('');
  }
  expect(sent[0].conversationId).toBe(sent[1].conversationId);
  expect(sent[0].conversationId).toMatch(/^[a-f0-9-]{36}$/);
  await page.getByRole('button', { name: '+ New chat' }).click();
  await expect(page.locator('.message')).toHaveCount(0);
  await page.getByLabel('Your message').fill('I prefer Python');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('');
  expect(sent[2].conversationId).not.toBe(sent[0].conversationId);
  await page.getByRole('button', { name: 'I prefer JavaScript', exact: true }).click();
  await expect(page.locator('.message')).toHaveCount(4);
  await expect(page.getByText(`Conversation: ${sent[0].conversationId}`)).toBeVisible();
  await page.screenshot({ path: 'test-results/screenshots/week3-map-browser.png', fullPage: true });
});
test('week3/02: 502 displays error without fabricating messages; empty input blocked', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5173');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeDisabled();
  await page.getByLabel('Your message').fill('__fail__');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Model request failed');
  await expect(page.locator('.message')).toHaveCount(0);
  await expect(page.getByLabel('Your message')).toHaveValue('__fail__');
});
test('week3/02: refresh drops local list; clear removes selected transcript', async ({ page }) => {
  await page.goto('http://127.0.0.1:5173');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await page.getByLabel('Your message').fill('Transient synthetic chat');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('.message')).toHaveCount(2);
  await page.getByRole('button', { name: 'Clear selected history' }).click();
  await expect(page.locator('.message')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await expect(page.locator('aside button')).toHaveCount(2);
});
test('week3/02: two new chats have distinct UUIDs and blank transcripts', async ({ page }) => {
  await page.goto('http://127.0.0.1:5173');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  const first = await page.getByText(/^Conversation:/).textContent();
  await page.getByRole('button', { name: '+ New chat' }).click();
  await expect(page.locator('.message')).toHaveCount(0);
  expect(await page.getByText(/^Conversation:/).textContent()).not.toBe(first);
  await expect(page.locator('aside button')).toHaveCount(3);
});
test('week3/02: switching back then sending uses the original chat ID', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/tutor/chat')) sent.push(r.postDataJSON());
  });
  await page.goto('http://127.0.0.1:5173');
  await expect(page.getByRole('button', { name: '+ New chat' })).toBeEnabled();
  await page.getByLabel('Your message').fill('Synthetic original A');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('.message')).toHaveCount(2);
  await page.getByRole('button', { name: '+ New chat' }).click();
  await page.getByLabel('Your message').fill('Synthetic separate B');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('');
  await page.getByRole('button', { name: 'Synthetic original A', exact: true }).click();
  await page.getByLabel('Your message').fill('Follow up A');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('.message')).toHaveCount(4);
  expect(sent[2].conversationId).toBe(sent[0].conversationId);
  expect(sent[1].conversationId).not.toBe(sent[0].conversationId);
});
test('week2/02 bonus: coding selector is sent for generation and evaluation, then retained in history', async ({
  page,
}) => {
  const sent = [];
  page.on('request', (r) => {
    if (/\/api\/practice\/(generate|review)$/.test(r.url())) sent.push(r.postDataJSON());
  });
  await page.goto('http://127.0.0.1:5172');
  await page.getByRole('button', { name: 'Interview practice', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Saved profile' })
    .selectOption({ label: 'Frontend Developer · Advanced' });
  await page.getByLabel('Interview rubric').selectOption('coding');
  await page.getByRole('button', { name: 'Generate and save questions' }).click();
  await expect(page.locator('pre').first()).toContainText('Synthetic response');
  await page.getByLabel('Question', { exact: true }).fill('Implement a counter');
  await page.getByLabel('Your answer').fill('function counter(){let n=0;return ()=>++n;}');
  await page.getByRole('button', { name: 'Evaluate and save' }).click();
  await expect(page.getByText('coding rubric', { exact: true })).toBeVisible();
  expect(sent.map((r) => r.rubric)).toEqual(['coding', 'coding']);
  await page.screenshot({
    path: 'test-results/screenshots/week2-interview-browser.png',
    fullPage: true,
  });
});
test('week2/01: preview, regenerate, editable confirmation and saved plan', async ({ page }) => {
  await page.goto('http://127.0.0.1:5172');
  await page.getByLabel('Saved goal').selectOption({ label: 'React foundations (synthetic)' });
  await page.getByRole('button', { name: 'Preview plan', exact: true }).click();
  await expect(page.getByText('5 days · 7.5 total hours')).toBeVisible();
  await page.getByRole('button', { name: 'Regenerate preview' }).click();
  await expect(page.getByLabel('Editable preview')).toBeVisible();
  await page.getByLabel('Editable preview').fill('Learner-approved synthetic plan');
  await page.getByRole('button', { name: 'Confirm and save draft' }).click();
  await expect(page.getByText('Learner-approved synthetic plan', { exact: true })).toBeVisible();
  await page.screenshot({
    path: 'test-results/screenshots/week2-planner-browser.png',
    fullPage: true,
  });
});
test('week2/02: profile creation, questions and persisted feedback on refresh', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5172');
  await page.getByRole('button', { name: 'Interview practice', exact: true }).click();
  await page.getByLabel('Role', { exact: true }).fill('Synthetic browser profile');
  await page.getByLabel('Topics, comma separated').fill('JavaScript, React');
  await page.getByRole('button', { name: 'Create profile' }).click();
  await expect(page.getByLabel('Saved profile')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Generate and save questions' }).click();
  await expect(page.locator('pre').first()).toContainText('Synthetic response');
  await page.getByLabel('Question', { exact: true }).fill('Explain closures');
  await page.getByLabel('Your answer').fill('Functions retain lexical scope.');
  await page.getByRole('button', { name: 'Evaluate and save' }).click();
  await expect(page.getByText('Explain closures', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Interview practice', exact: true }).click();
  await page
    .getByLabel('Saved profile')
    .selectOption({ label: 'Synthetic browser profile · Beginner' });
  await expect(page.getByText('Explain closures', { exact: true })).toBeVisible();
});
test('week2/03: draft remains unapproved until edited and explicitly approved', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5172');
  await page.getByRole('button', { name: 'Project reviews', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Submission', exact: true })
    .selectOption({ label: 'Synthetic task API · pending' });
  await page.getByRole('button', { name: 'Generate new draft' }).click();
  await expect(page.getByText('draft', { exact: true })).toBeVisible();
  await page
    .getByLabel('Edit feedback before approval')
    .fill('Instructor-approved browser feedback');
  await page.getByRole('button', { name: 'Approve feedback', exact: true }).click();
  await expect(page.getByText('approved', { exact: true })).toBeVisible();
  await expect(
    page.getByText('Instructor-approved browser feedback', { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: 'test-results/screenshots/week2-review-browser.png',
    fullPage: true,
  });
});
test('week2/03: page refresh restores both approved feedback and a second draft', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5172');
  await page.getByRole('button', { name: 'Project reviews', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Submission', exact: true })
    .selectOption({ label: 'Synthetic task API · reviewed' });
  await expect(
    page.getByText('Instructor-approved browser feedback', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Generate new draft' }).click();
  await expect(page.getByText('draft', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Project reviews', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Submission', exact: true })
    .selectOption({ label: 'Synthetic task API · reviewed' });
  await expect(
    page.getByText('Instructor-approved browser feedback', { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Edit feedback before approval')).toBeVisible();
});
