import { Schema } from 'mongoose';
import { ROLES } from '../domain/permissions.js';

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  role: { type: String, enum: ROLES, required: true },
  // Left out of every query that doesn't ask for it by name.
  passwordHash: { type: String, required: true, select: false },
});

/** @param {import('mongoose').Connection} connection */
export const userModel = (connection) => connection.model('User', userSchema);
