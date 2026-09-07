import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import User from '../models/User.js';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '7d';

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export async function register(req, res) {
  const { username, email, password } = req.body ?? {};

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' });
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    return res.status(409).json({ error: 'username or email already in use' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ username, email, passwordHash });

  const token = signToken(user._id.toString());
  return res.status(201).json({
    token,
    user: { id: user._id, username: user.username, email: user.email },
  });
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = await User.findOne({ email });

  // Generic response either way so we don't reveal which emails are registered.
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));
  if (!passwordOk) {
    return res.status(401).json({ error: 'invalid credentials' });
  }

  const token = signToken(user._id.toString());
  return res.json({
    token,
    user: { id: user._id, username: user.username, email: user.email },
  });
}
