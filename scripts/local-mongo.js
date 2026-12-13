import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const dbPath = resolve('.cache/dev-mongo');
await mkdir(dbPath, { recursive: true });
const mongo = await MongoMemoryServer.create({
  binary: { downloadDir: resolve('.cache/mongodb') },
  instance: { ip: '127.0.0.1', port: 27017, dbPath, storageEngine: 'wiredTiger' },
});
console.log('Local MongoDB: mongodb://127.0.0.1:27017/scaler_ai');
console.log('Data stays in .cache/dev-mongo across restarts. Stop with Ctrl+C.');
async function stop() {
  await mongo.stop({ doCleanup: false });
  process.exit();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
