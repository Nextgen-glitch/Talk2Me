const jwt = require('jsonwebtoken');

// These defaults are overridden by the config object passed from index.js
let JWT_SECRET = process.env.JWT_SECRET || 'talk2me-super-secret-key-change-in-production';
let JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function configure(secret, expiresIn) {
  JWT_SECRET = secret || JWT_SECRET;
  JWT_EXPIRES_IN = expiresIn || JWT_EXPIRES_IN;
}

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

module.exports = { generateToken, verifyToken, configure, JWT_SECRET };
