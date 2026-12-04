import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from './errorHandler.js';

export const protect = asyncHandler(async (req, _res, next) => {
  let token = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  } else if (typeof req.query?.access_token === 'string' && req.query.access_token.length > 10) {
    // Last-resort channel for sandboxed previews whose proxy strips credential headers.
    token = req.query.access_token;
  }

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'smartlms_dev_access_secret_change_in_production_2026');
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'User account not found');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account has been suspended');
  }

  req.user = user;
  next();
});

export const optionalAuth = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : req.cookies?.accessToken;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'smartlms_dev_access_secret_change_in_production_2026');
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    } else if (typeof req.query?.access_token === 'string' && req.query.access_token.length > 10) {
      const decoded = jwt.verify(req.query.access_token, process.env.JWT_ACCESS_SECRET || 'smartlms_dev_access_secret_change_in_production_2026');
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, `Access denied for role '${req.user.role}'`));
  }
  next();
};
