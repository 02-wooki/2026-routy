// src/index.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { connectDB } from './db/database.js';
import authRouter from './routes/auth.js';
import userRouter from './routes/user.js';
import routeRouter from './routes/route.js';
import commentRouter from './routes/comment.js';
import searchRouter from './routes/search.js';
import exploreRouter from './routes/explore.js';

const app = express();
const PORT = process.env.PORT || 3000;

// ─── 미들웨어 ──────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 요청 로거
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ─── 라우터 등록 ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/route', routeRouter);
app.use('/api/comment', commentRouter);
app.use('/api/search', searchRouter);
app.use('/api/explore', exploreRouter);

// ─── 헬스체크 ─────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'routy-api', timestamp: new Date().toISOString() });
});

// ─── 404 핸들러 ────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: '요청한 리소스를 찾을 수 없습니다.' },
  });
});

// ─── 전역 에러 핸들러 ──────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);
  res.status(500).json({
    error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다.' },
  });
});

// ─── 서버 시작 ─────────────────────────────────────────────────────────────────
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Routy API Server running on http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/health`);
  });
};

startServer();

export default app;
