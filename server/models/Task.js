import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

export const STATUSES = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [1, 'Title must be at least 1 character'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: todo, doing, done' },
      default: 'todo',
    },
    dueDate: {
      type: Date,
    },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

// Speeds up "tasks of this course, newest first"
taskSchema.index({ course: 1, createdAt: -1 });

export default mongoose.model('Task', taskSchema);
