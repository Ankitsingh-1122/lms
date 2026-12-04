import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

let memoryServer = null;
let usingInMemory = false;

export const isUsingInMemoryDB = () => usingInMemory;

export async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartlms';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    usingInMemory = false;
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return { uri, isInMemory: false };
  } catch (err) {
    if (process.env.ALLOW_IN_MEMORY_DB === 'false') {
      console.error('[DB] Failed to connect to MongoDB:', err.message);
      throw err;
    }

    console.warn(`[DB] Local MongoDB unavailable (${err.message}). Starting embedded MongoDB server...`);
    const dbPath = path.resolve(process.cwd(), '.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    try {
      const { createMongodbTwinServer } = await import('@volter/twin-mongodb');
      memoryServer = await createMongodbTwinServer({ root: dbPath });
      const memUri = `${memoryServer.url}/smartlms`;
      await mongoose.connect(memUri);
      usingInMemory = true;
      console.log(`[DB] Connected to embedded MongoDB twin instance at ${memUri}`);
      return { uri: memUri, isInMemory: true };
    } catch (twinErr) {
      console.warn(`[DB] Embedded twin fallback error (${twinErr.message}), trying MongoMemoryServer...`);
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      try {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbPath,
            storageEngine: 'wiredTiger',
          },
        });
      } catch {
        memoryServer = await MongoMemoryServer.create();
      }

      const memUri = memoryServer.getUri('smartlms');
      await mongoose.connect(memUri);
      usingInMemory = true;
      console.log(`[DB] Connected to embedded MongoDB instance`);
      return { uri: memUri, isInMemory: true };
    }
  }
}

export async function disconnectDB() {
  try {
    if (mongoose.connection?.readyState === 1) {
      await mongoose.connection.db.admin().command({ fsync: 1 });
    }
  } catch {
    // ignore if unsupported
  }
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
