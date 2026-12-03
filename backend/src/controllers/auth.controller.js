import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const signToken = (user) => jwt.sign({ id: user._id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name) throw new ApiError(400, 'Enter your name.');
  if (!EMAIL_RE.test(email)) throw new ApiError(400, 'Enter a valid email address.');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters.');
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists.');

  // New users get free credits so they can try the product before paying.
  const user = await User.create({ name, email, password, credits: env.credits.freeOnSignup });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = await User.findOne({ email }).select('+password');
  // Same message for "no user" and "wrong password" so attackers cannot discover which emails exist.
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Incorrect email or password.');

  res.json({ token: signToken(user), user: user.toPublic() });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});
