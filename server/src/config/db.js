import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connect to MongoDB using the configured URI.
 */
export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Return human-readable MongoDB connection status for health checks.
 */
export function getDbStatus() {
  const { readyState, name } = mongoose.connection;
  return {
    state: READY_STATE_LABELS[readyState] ?? 'unknown',
    readyState,
    name: name || null,
  };
}

/**
 * Execute work inside a MongoDB transaction when supported (replica set / Atlas),
 * falling back cleanly to direct execution on standalone local instances.
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const isStandaloneError =
      error?.code === 20 ||
      /Transaction numbers are only allowed on a replica set/i.test(error?.message ?? '');
    if (isStandaloneError) {
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
