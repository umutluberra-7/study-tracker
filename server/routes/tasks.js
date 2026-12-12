import { Router } from 'express';
import Task, { STATUSES } from '../models/Task.js';
import Course from '../models/Course.js';
import HttpError from '../middleware/HttpError.js';
import pick from '../utils/pick.js';

const router = Router();

const CREATE_FIELDS = ['title', 'course', 'status', 'dueDate'];
const UPDATE_FIELDS = ['title', 'status', 'dueDate'];
const COURSE_FIELDS = 'name code';
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// A real ObjectId is exactly 24 hex characters.
function isObjectId(value) {
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

function parsePositiveInt(value, name, defaultValue) {
  if (value === undefined) return defaultValue;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new HttpError(400, `Invalid ${name}`, [
      { field: name, message: `${name} must be a positive integer` },
    ]);
  }
  return number;
}

// GET /api/tasks?status=&course=&page=&limit=
router.get('/', async (req, res) => {
  const { status, course } = req.query;
  const filter = {};

  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, 'Invalid status', [
        { field: 'status', message: `Status must be one of: ${STATUSES.join(', ')}` },
      ]);
    }
    filter.status = status;
  }

  if (course !== undefined) {
    if (!isObjectId(course)) {
      throw new HttpError(400, 'Invalid id', [
        { field: 'course', message: 'Course must be a valid id' },
      ]);
    }
    filter.course = course;
  }

  const page = parsePositiveInt(req.query.page, 'page', 1);
  const limit = parsePositiveInt(req.query.limit, 'limit', DEFAULT_LIMIT);
  if (limit > MAX_LIMIT) {
    throw new HttpError(400, 'Invalid limit', [
      { field: 'limit', message: `limit must be at most ${MAX_LIMIT}` },
    ]);
  }

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // newest first; _id breaks ties
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('course', COURSE_FIELDS),
    Task.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total });
});

// GET /api/tasks/:id
router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate('course', COURSE_FIELDS);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.json(task);
});

// POST /api/tasks
router.post('/', async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);

  // If a course is given, it must be a valid id AND exist.
  // (A missing course is reported by the schema's "required" rule.)
  if (data.course !== undefined && data.course !== null && data.course !== '') {
    if (!isObjectId(data.course)) {
      throw new HttpError(400, 'Validation failed', [
        { field: 'course', message: 'Course must be a valid id' },
      ]);
    }
    const courseExists = await Course.exists({ _id: data.course });
    if (!courseExists) {
      throw new HttpError(404, `Course ${data.course} does not exist`);
    }
  }

  const task = await Task.create(data);
  await task.populate('course', COURSE_FIELDS);
  res.status(201).json(task);
});

// PATCH /api/tasks/:id  (title, status, dueDate only)
router.patch('/:id', async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    pick(req.body, UPDATE_FIELDS),
    { returnDocument: 'after', runValidators: true },
  ).populate('course', COURSE_FIELDS);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.json(task);
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }
  res.status(204).end();
});

export default router;
