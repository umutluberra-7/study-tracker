import express from 'express';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routers will be mounted here: app.use('/api/courses', ...), app.use('/api/tasks', ...)

// These two must stay LAST
app.use(notFound);
app.use(errorHandler);

export default app;
