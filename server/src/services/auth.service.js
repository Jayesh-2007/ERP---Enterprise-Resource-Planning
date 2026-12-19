import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  ROLE_TYPES,
  buildDefaultFieldPermissions,
  buildModuleAccessForPosition,
} from '../constants/roles.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/error.middleware.js';

export const signupSchema = z.object({
  loginId: z
    .string()
    .trim()
    .min(6, 'Login ID must be between 6 and 12 characters')
    .max(12, 'Login ID must be between 6 and 12 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Login ID can only contain letters, numbers, _ and -'),
  email: z.string().trim().email('Please enter a valid Email ID').toLowerCase(),
  password: z
    .string()
    .min(9, 'Password must be more than 8 characters')
    .regex(/[a-z]/, 'Password must include a lowercase letter')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[^a-zA-Z0-9]/, 'Password must include a special character'),
  name: z.string().trim().max(100).optional(),
  position: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  loginId: z.string().trim().min(1, 'Login ID is required'),
  password: z.string().min(1, 'Password is required'),
  loginAs: z.enum([ROLE_TYPES.SYSTEM_ADMIN, ROLE_TYPES.SYSTEM_USER]).optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(100).optional(),
  address: z.string().trim().max(300).optional(),
  mobileNumber: z.string().trim().max(25).optional(),
  avatarDataUrl: z
    .string()
    .max(500000, 'Profile photo must be smaller than 500KB')
    .optional(),
});

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      loginId: user.loginId,
      roleType: user.roleType,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * Register a new System User enforcing Excalidraw mockup rules:
 * unique 6-12 char Login ID, unique Email ID, strong password (>8 chars).
 */
export async function signupUser(payload) {
  const existingLogin = await User.findOne({ loginId: payload.loginId });
  if (existingLogin) {
    throw new AppError('Login ID is already taken', 409);
  }

  const existingEmail = await User.findOne({ email: payload.email });
  if (existingEmail) {
    throw new AppError('Email ID is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const position = payload.position || 'Sales User';

  const user = await User.create({
    loginId: payload.loginId,
    email: payload.email,
    passwordHash,
    roleType: ROLE_TYPES.SYSTEM_USER,
    position,
    name: payload.name || payload.loginId,
    moduleAccess: buildModuleAccessForPosition(position),
    fieldPermissions: buildDefaultFieldPermissions(),
  });

  const token = signToken(user);
  return { token, user: user.toSafeObject() };
}

/**
 * Authenticate by Login ID + Password, enforcing role portal match if requested.
 */
export async function loginUser({ loginId, password, loginAs }) {
  const user = await User.findOne({ loginId }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('Invalid Login Id or Password', 401);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid Login Id or Password', 401);
  }

  if (loginAs && user.roleType !== loginAs) {
    throw new AppError('Invalid Login Id or Password', 401);
  }

  const token = signToken(user);
  return { token, user: user.toSafeObject() };
}

/**
 * Update the authenticated user's own profile.
 * Email ID and Position are strictly immutable by the user per mockup rules.
 */
export async function updateOwnProfile(userId, updates) {
  const allowedFields = {};
  if (updates.name !== undefined) allowedFields.name = updates.name;
  if (updates.address !== undefined) allowedFields.address = updates.address;
  if (updates.mobileNumber !== undefined) allowedFields.mobileNumber = updates.mobileNumber;
  if (updates.avatarDataUrl !== undefined) allowedFields.avatarDataUrl = updates.avatarDataUrl;

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: allowedFields },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError('User not found', 404);
  }

  return updated.toSafeObject();
}

/**
 * Lightweight active staff list for order assignee/responsible dropdowns.
 */
export async function listStaffDirectory() {
  return User.find({ isActive: true })
    .select('_id loginId name position')
    .sort({ name: 1 });
}
