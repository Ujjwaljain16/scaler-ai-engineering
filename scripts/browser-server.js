import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createServer } from 'vite';
import { createWeek2App } from '../week-2/src/app.js';
import { createWeek3App } from '../week-3/src/app.js';
import { createMemory } from '../week-3/01-memory-enabled-tutor/memory.js';
import { seed } from '../week-2/scripts/seed-data.js';
import { createMongoStorage } from '../week-3/03-persistent-conversation-memory/storage.js';
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
await seed();
const ai = async (messages) => {
  await new Promise((r) => setTimeout(r, 200));
  if (messages.at(-1).content === '__fail__') throw Error('Synthetic failure');
  return 'Synthetic response for browser verification';
};
const api2 = createWeek2App({ ai }).listen(3200, '127.0.0.1');
const api3 = createWeek3App({ ai, storage: createMemory() }).listen(3300, '127.0.0.1');
const ui2 = await createServer({
  root: 'week-2',
  server: { host: '127.0.0.1', port: 5172, strictPort: true },
});
await ui2.listen();
const ui3 = await createServer({
  root: 'week-3',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
await ui3.listen();
const persistent = createWeek3App({ ai, mode: 'mongo', storage: createMongoStorage() }).listen(
  3301,
  '127.0.0.1',
);
const uiPersistent = await createServer({
  root: 'week-3',
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:3301' },
  },
});
await uiPersistent.listen();
async function stop() {
  api2.close();
  api3.close();
  persistent.close();
  await ui2.close();
  await ui3.close();
  await uiPersistent.close();
  await mongoose.disconnect();
  await mongo.stop();
  process.exit();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
