import { signup, login } from '../services/authService.js';
import { validateSignup, validateLogin } from '../utils/validation.js';
import logger from '../utils/logger.js';

export const signupUser = async (req, res, next) => {
  try {
    const { error } = validateSignup(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map((d) => d.message),
      });
    }

    const user = await signup(req.body);

    res.status(201).json({
      message: 'User created successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { error } = validateLogin(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details.map((d) => d.message),
      });
    }

    const { email, password } = req.body;
    const result = await login(email, password);

    res.json({
      message: 'Login successful',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    res.json({
      user: {
        id: req.user.userId,
        email: req.user.email,
        name: req.user.name,
      },
    });
  } catch (error) {
    next(error);
  }
};
