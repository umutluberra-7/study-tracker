import express from 'express';
import coursesRouter from './routes/courses.js';
import tasksRouter from './routes/tasks.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/courses', coursesRouter);
app.use('/api/tasks', tasksRouter);

// These two must stay LAST
app.use(notFound);
app.use(errorHandler);

export default app;
