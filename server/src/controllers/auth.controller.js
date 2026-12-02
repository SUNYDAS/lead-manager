const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt.util');
const { buildUserProfile } = require('../utils/userProfile.util');

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

async function login(req, res) {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // The frontend routes admin/client through separate login forms; a
  // correct password for the wrong portal is treated the same as a wrong
  // password so this can't be used to enumerate which portal an email belongs to.
  if (role && user.role !== role) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  res.cookie(REFRESH_COOKIE, refreshToken, REFRESH_COOKIE_OPTS);
  res.json({
    accessToken,
    user: await buildUserProfile(user),
  });
}

async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) {
    return res.status(401).json({ error: 'Missing refresh token' });
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    return res.status(401).json({ error: 'User no longer exists' });
  }

  const accessToken = signAccessToken(user);
  res.json({ accessToken });
}

function logout(req, res) {
  res.clearCookie(REFRESH_COOKIE, REFRESH_COOKIE_OPTS);
  res.status(204).send();
}

module.exports = { login, refresh, logout };
