import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const DEMO_JWT_ACCESS_SECRET = 'smartlms_dev_access_secret_change_in_production_2026';
const DEMO_JWT_REFRESH_SECRET = 'smartlms_dev_refresh_secret_change_in_production_2026';

export function signAccessToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_ACCESS_SECRET || DEMO_JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '7d' }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_REFRESH_SECRET || DEMO_JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '30d' }
  );
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function setAuthCookies(res, accessToken, refreshToken) {
  // Same-origin app: SameSite=Lax httpOnly cookies are sent on every same-site request.
  // (The preview tunnel strips the Authorization header, so cookies are the reliable channel.)
  const isSecure = process.env.NODE_ENV === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'lax',
    path: '/',
  };
  res.cookie('accessToken', accessToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie('refreshToken', refreshToken, {
    ...cookieOpts,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  const isSecure = process.env.NODE_ENV === 'production';
  const opts = { httpOnly: true, secure: isSecure, sameSite: 'lax', path: '/' };
  res.clearCookie('accessToken', opts);
  res.clearCookie('refreshToken', opts);
}
