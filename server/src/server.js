import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDB(env.MONGODB_URI);
    console.log(`MongoDB connected: ${env.MONGODB_URI}`);

    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`Shiv Furniture ERP API listening on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
