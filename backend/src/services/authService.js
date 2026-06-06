import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';
import logger from '../utils/logger.js';

export const signup = async (userData) => {
  const { name, email, password } = userData;

  // Check if user exists
  const existingUser = await query('SELECT id FROM users WHERE email = $1', [
    email,
  ]);

  if (existingUser.rows.length > 0) {
    const error = new Error('User already exists');
    error.code = 'USER_EXISTS';
    throw error;
  }

  // Hash password
  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  // Create user
  const result = await query(
    `INSERT INTO users (name, email, password_hash) 
         VALUES ($1, $2, $3) 
         RETURNING id, name, email, created_at`,
    [name, email, passwordHash],
  );

  logger.info(`New user registered: ${email}`);
  return result.rows[0];
};

export const login = async (email, password) => {
  // Get user
  const result = await query(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1 AND is_active = true',
    [email],
  );

  if (result.rows.length === 0) {
    const error = new Error('Invalid credentials');
    error.status = 401;
    throw error;
  }

  const user = result.rows[0];

  // Verify password
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    const error = new Error('Invalid credentials');
    error.status = 401;
    throw error;
  }

  // Generate JWT
  const token = jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN },
  );

  logger.info(`User logged in: ${email}`);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
};
