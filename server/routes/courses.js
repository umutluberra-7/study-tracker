import { Router } from 'express';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';
import pick from '../utils/pick.js';

const router = Router();
const ALLOWED_FIELDS = ['name', 'code'];

// GET /api/courses
router.get('/', async (req, res) => {
  const courses = await Course.find().sort({ name: 1 });
  res.json(courses);
});

// GET /api/courses/:id
router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id); // malformed id -> CastError -> 400
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  res.json(course);
});

// POST /api/courses
router.post('/', async (req, res) => {
  const course = await Course.create(pick(req.body, ALLOWED_FIELDS));
  res.status(201).json(course);
});

// PATCH /api/courses/:id
router.patch('/:id', async (req, res) => {
  const course = await Course.findByIdAndUpdate(
    req.params.id,
    pick(req.body, ALLOWED_FIELDS),
    { returnDocument: 'after', runValidators: true },
  );
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  res.json(course);
});

// DELETE /api/courses/:id
router.delete('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }
  const taskCount = await Task.countDocuments({ course: course._id });
  if (taskCount > 0) {
    throw new HttpError(
      409,
      `Cannot delete course: it still has ${taskCount} task(s). Delete them first.`,
    );
  }
  await course.deleteOne();
  res.status(204).end();
});

export default router;
