// src/middleware/auth.js
import jwt from 'jsonwebtoken';

export const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({
      error: {
        code: 'AUTH_TOKEN_MISSING',
        message: '인증 토큰이 필요합니다.',
      },
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      error: {
        code: 'AUTH_TOKEN_INVALID',
        message: '유효하지 않거나 만료된 토큰입니다.',
      },
    });
  }
};
