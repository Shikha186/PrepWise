import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

connectDB()
  .then(() => app.listen(env.port, () => console.log(`PrepWise API running on port ${env.port} (${env.nodeEnv})`)))
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
