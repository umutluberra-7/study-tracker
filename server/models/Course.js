import mongoose from 'mongoose';
import { toJSONOptions } from './toJSON.js';

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
      uppercase: true,
      unique: true, // creates a unique index -> duplicate gives error code 11000
    },
  },
  { timestamps: true, toJSON: toJSONOptions },
);

export default mongoose.model('Course', courseSchema);
