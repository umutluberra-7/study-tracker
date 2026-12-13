// Inserts sample courses and tasks. Safe to run repeatedly:
// every record is matched by a natural key and only inserted if missing.
import mongoose from 'mongoose';
import Course from './models/Course.js';
import Task from './models/Task.js';

const uri = process.env.MONGODB_URI; // seed.js is allowed to read this directly
if (!uri) {
  console.error('MONGODB_URI is not set');
  process.exit(1);
}

const courses = [
  { code: 'WEB101', name: 'Web Programming' },
  { code: 'DB201', name: 'Database Systems' },
  { code: 'ALG150', name: 'Algorithms' },
];

const tasks = [
  { course: 'WEB101', title: 'Split app.js and server.js', status: 'done' },
  { course: 'WEB101', title: 'Write the central error handler', status: 'done' },
  { course: 'WEB101', title: 'Build the React client', status: 'doing', dueDate: '2026-12-15' },
  { course: 'WEB101', title: 'Write compose.yaml', status: 'todo', dueDate: '2026-12-16' },
  { course: 'DB201', title: 'Read about indexes', status: 'doing' },
  { course: 'DB201', title: 'Practice aggregation queries', status: 'todo', dueDate: '2026-12-20' },
  { course: 'ALG150', title: 'Solve 5 graph problems', status: 'todo' },
];

try {
  await mongoose.connect(uri);
  await Course.init(); // make sure the unique index on code exists

  let newCourses = 0;
  const idByCode = {};
  for (const course of courses) {
    const result = await Course.updateOne(
      { code: course.code },
      { $setOnInsert: { name: course.name } },
      { upsert: true, runValidators: true },
    );
    newCourses += result.upsertedCount;
    const doc = await Course.findOne({ code: course.code });
    idByCode[course.code] = doc._id;
  }

  let newTasks = 0;
  for (const task of tasks) {
    const courseId = idByCode[task.course];
    const result = await Task.updateOne(
      { title: task.title, course: courseId },
      { $setOnInsert: { status: task.status, dueDate: task.dueDate } },
      { upsert: true, runValidators: true },
    );
    newTasks += result.upsertedCount;
  }

  console.log(`Seed finished: ${newCourses} new course(s), ${newTasks} new task(s).`);
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
