// src/routes/auth.js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User, RefreshToken } from '../db/database.js';

const router = Router();

// ─── 토큰 생성 유틸 ────────────────────────────────────────────────────────────
const createTokens = (userId) => {
  const accessToken = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
  const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
  });
  return { accessToken, refreshToken };
};

// ─── POST /api/auth/register ───────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  const { email, password, nickname } = req.body;

  if (!email || !password || !nickname) {
    return res.status(400).json({
      error: { code: 'AUTH_MISSING_FIELDS', message: '이메일, 비밀번호, 닉네임은 필수입니다.' },
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: { code: 'AUTH_INVALID_EMAIL', message: '이메일 형식이 올바르지 않습니다.' },
    });
  }
  if (password.length < 8) {
    return res.status(400).json({
      error: { code: 'AUTH_WEAK_PASSWORD', message: '비밀번호는 최소 8자 이상이어야 합니다.' },
    });
  }

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: { code: 'AUTH_EMAIL_CONFLICT', message: '이미 사용 중인 이메일입니다.' },
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();

    const newUser = await User.create({
      _id: id,
      email,
      password: hashedPassword,
      nickname
    });

    return res.status(201).json({
      message: '회원가입이 완료되었습니다.',
      user: { id: newUser._id, email: newUser.email, nickname: newUser.nickname },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '회원가입 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: { code: 'AUTH_MISSING_FIELDS', message: '이메일과 비밀번호를 입력해 주세요.' },
    });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        error: { code: 'AUTH_INVALID_CREDENTIALS', message: '이메일 또는 비밀번호가 일치하지 않습니다.' },
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        error: { code: 'AUTH_INVALID_CREDENTIALS', message: '이메일 또는 비밀번호가 일치하지 않습니다.' },
      });
    }

    const { accessToken, refreshToken } = createTokens(user._id);

    // 리프레시 토큰 저장
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RefreshToken.findOneAndUpdate(
      { _id: refreshToken },
      { user_id: user._id, expires_at: expiresAt },
      { upsert: true, new: true }
    );

    return res.status(200).json({
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        nickname: user.nickname,
        profileImage: user.profile_image,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '로그인 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/auth/refresh ────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      error: { code: 'AUTH_MISSING_REFRESH_TOKEN', message: '리프레시 토큰이 필요합니다.' },
    });
  }

  try {
    const stored = await RefreshToken.findById(refreshToken);
    if (!stored || stored.expires_at < new Date()) {
      if (stored) {
        await RefreshToken.findByIdAndDelete(refreshToken);
      }
      return res.status(403).json({
        error: { code: 'AUTH_REFRESH_TOKEN_INVALID', message: '리프레시 토큰이 만료되었거나 유효하지 않습니다.' },
      });
    }

    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      const { accessToken, refreshToken: newRefreshToken } = createTokens(decoded.id);

      // 토큰 교체 (Rotation)
      await RefreshToken.findByIdAndDelete(refreshToken);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await RefreshToken.create({
        _id: newRefreshToken,
        user_id: decoded.id,
        expires_at: expiresAt
      });

      return res.status(200).json({ accessToken, refreshToken: newRefreshToken });
    } catch {
      return res.status(403).json({
        error: { code: 'AUTH_REFRESH_TOKEN_INVALID', message: '리프레시 토큰이 만료되었거나 유효하지 않습니다.' },
      });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '토큰 갱신 중 오류가 발생했습니다.' },
    });
  }
});

export default router;
