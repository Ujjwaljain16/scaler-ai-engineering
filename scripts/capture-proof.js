import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parse } from 'dotenv';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { chromium } from '@playwright/test';
import { createAI } from '../shared/ai.js';
import { createWeek3App } from '../week-3/src/app.js';
import { createMemory } from '../week-3/01-memory-enabled-tutor/memory.js';
import { Conversation, Message } from '../week-3/03-persistent-conversation-memory/models.js';
import { startTutorProcess } from './process-client.js';
import { serve } from '../test/helpers.js';

// These are rendered API/query reports, not native Compass or terminal screenshots.
const folder = 'docs/evidence/screenshots';
const resources = new Set();
const capturedAt = new Date().toISOString();
const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
let mongo, browser;
async function exchange(server, path, method, request, expected) {
  const response = await fetch(server.base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(70000),
    ...(request === undefined ? {} : { body: JSON.stringify(request) }),
  });
  const body = await response.json();
  const result = {
    method,
    path,
    request: request ?? null,
    status: response.status,
    response: body,
  };
  assert.equal(response.status, expected, JSON.stringify(result));
  return result;
}
function block(title, data) {
  return `<section><h2>${escape(title)}</h2><pre>${escape(JSON.stringify(data, null, 2))}</pre></section>`;
}
async function capture(page, name, title, description, content) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escape(title)}</title>
  <style>body{margin:0;padding:40px;background:#101623;color:#e7ecf6;font-family:system-ui,sans-serif}main{max-width:1200px;margin:auto}h1{font-size:30px;margin:10px 0}h2{font-size:20px}p{line-height:1.6;color:#b8c6da}.tag{color:#83cbbb;text-transform:uppercase;letter-spacing:.12em;font-size:13px}section{background:#182335;border:1px solid #34465f;padding:22px;border-radius:12px;margin-top:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 Consolas,monospace}.columns{display:grid;grid-template-columns:1fr 1fr;gap:20px}.note{border-left:3px solid #83cbbb;padding-left:14px}</style>
  <main><span class="tag">AI Engineering · captured evidence</span><h1>${escape(title)}</h1><p>${escape(description)}</p><p class="note">Rendered from actual HTTP exchanges and MongoDB queries. This is an evidence report, not a native Compass or terminal screenshot. Synthetic data only.</p><p>Captured: ${escape(capturedAt)}</p>${content}</main></html>`;
  await page.setContent(html);
  await page.screenshot({ path: `${folder}/${name}.png`, fullPage: true });
  console.log(`Captured ${name}`);
}
try {
  await mkdir(folder, { recursive: true });
  const env = { ...parse(await readFile('.env')), ...process.env };
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const before = await startTutorProcess(env, 'mongo', mongo.getUri());
  resources.add(before);
  const conversationId = 'restart-proof-synthetic';
  const first = await exchange(
    before,
    '/api/tutor/chat',
    'POST',
    {
      conversationId,
      prompt: 'My preferred programming language is JavaScript. Acknowledge it in one sentence.',
    },
    200,
  );
  assert.equal(await Conversation.countDocuments({ _id: conversationId }), 1);
  assert.equal(await Message.countDocuments({ conversationId }), 2);
  const firstPid = before.pid;
  await before.close();
  resources.delete(before);
  const after = await startTutorProcess(env, 'mongo', mongo.getUri());
  resources.add(after);
  assert.notEqual(firstPid, after.pid);
  const retained = await exchange(
    after,
    `/api/conversations/${conversationId}/messages`,
    'GET',
    undefined,
    200,
  );
  assert.equal(retained.response.messages.length, 2);
  const followup = await exchange(
    after,
    '/api/tutor/chat',
    'POST',
    {
      conversationId,
      prompt: 'Which programming language did I tell you I prefer? Reply in one sentence.',
    },
    200,
  );
  assert.match(followup.response.response, /JavaScript/i);
  assert.equal(await Message.countDocuments({ conversationId }), 4);
  const documents = {
    conversationQuery: { _id: conversationId },
    conversations: await Conversation.find({ _id: conversationId }).lean(),
    messageQuery: { conversationId },
    sort: { createdAt: 1, _id: 1 },
    messages: await Message.find({ conversationId }).sort({ createdAt: 1, _id: 1 }).lean(),
  };
  const invalid = await exchange(
    after,
    '/api/tutor/chat',
    'POST',
    { conversationId: 'bad id', prompt: 'Synthetic request' },
    400,
  );
  // Real provider rejection using an intentionally invalid credential. No real key is displayed.
  const rejected = await serve(
    createWeek3App({
      mode: 'map',
      storage: createMemory(),
      ai: createAI({ ...env, GEMINI_API_KEY: 'invalid-evidence-key' }),
    }),
  );
  resources.add(rejected);
  const provider = await exchange(
    rejected,
    '/api/tutor/chat',
    'POST',
    { conversationId: 'provider-proof', prompt: 'Synthetic provider failure demonstration' },
    502,
  );
  const proof = {
    capturedAt,
    model: env.GEMINI_MODEL,
    provenance:
      'Actual MongoDB queries and production backend HTTP responses. Screenshots render these records; Compass is not installed.',
    restart: {
      firstPid,
      secondPid: after.pid,
      oldProcessExited: true,
      sameConversationId: conversationId,
      first,
      retained,
      followup,
    },
    documents,
    invalid,
    provider: {
      setup:
        'Intentionally invalid provider credential; actual upstream rejection, not a spontaneous outage',
      ...provider,
    },
  };
  await writeFile(`${folder}/extra-proof.json`, JSON.stringify(proof, null, 2));
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  await capture(
    page,
    'mongodb-documents',
    'MongoDB: Conversation and Message documents',
    'Actual synthetic database records after two successful turns. One conversation, four messages; string reference matches the Conversation ID.',
    `<div class="columns">${block('Conversation collection · 1 document', documents.conversations)}${block('Message collection · 4 documents', documents.messages)}</div>`,
  );
  await capture(
    page,
    'http-error-responses',
    'Validation and provider failure: HTTP 400 / 502',
    '400 uses an invalid conversation ID. 502 demonstrates actual provider rejection with an intentionally invalid API credential; the credential is not included in the report.',
    `<div class="columns">${block('HTTP 400 · invalid input', invalid)}${block('HTTP 502 · provider rejection', provider)}</div>`,
  );
  await capture(
    page,
    'backend-restart-recall',
    'MongoDB memory survives a backend process restart',
    'The first production backend process exited. A new backend PID retrieved the stored pair and correctly recalled JavaScript using the same conversation ID.',
    block('Process lifecycle', {
      firstPid,
      oldProcessExited: true,
      secondPid: after.pid,
      sameConversationId: conversationId,
      messageCountBeforeRestart: 2,
      messageCountAfterFollowup: 4,
    }) +
      `<div class="columns">${block('Before restart · HTTP 200', first)}${block('After restart · HTTP 200', followup)}</div>` +
      block('Stored messages retrieved before the follow-up', retained),
  );
} finally {
  if (browser) await browser.close();
  for (const resource of resources) await resource.close();
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}
