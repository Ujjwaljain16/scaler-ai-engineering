import '../../shared/config.js';
import { connectDatabase } from '../../shared/config.js';
import { createAI } from '../../shared/ai.js';
import { createMemory } from '../01-memory-enabled-tutor/memory.js';
import { createMongoStorage } from '../03-persistent-conversation-memory/storage.js';
import { createWeek3App } from './app.js';
const mode = process.env.MEMORY_MODE || 'map';
if (!['stateless', 'array', 'map', 'mongo'].includes(mode)) throw new Error('Invalid MEMORY_MODE');
if (mode === 'mongo') await connectDatabase();
const storage = mode === 'mongo' ? createMongoStorage() : createMemory(mode);
const port = Number(process.env.PORT ?? 3300);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
const server = createWeek3App({ ai: createAI(), storage, mode }).listen(port, '127.0.0.1', () => {
  console.log(`Week 3 API (${mode}): http://127.0.0.1:${server.address().port}`);
  process.send?.({ type: 'ready', port: server.address().port, pid: process.pid, mode });
});
