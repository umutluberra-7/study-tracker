import config from './config.js';
import mongoose from 'mongoose';
import app from './app.js';

async function start() {
  await mongoose.connect(config.mongodbUri);
  console.log('Connected to MongoDB');

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`API listening on port ${config.port} (${config.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
