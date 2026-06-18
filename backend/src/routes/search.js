// src/routes/search.js
import { Router } from 'express';
import { Route, TrendingKeyword } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// ─── GET /api/search ───────────────────────────────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  const { q = '', sort = 'latest', page = '1' } = req.query;
  const pageNum = parseInt(page) || 1;
  const limit = 10;
  const offset = (pageNum - 1) * limit;

  try {
    // 검색어 기반 쿼리 (제목, 태그 대상)
    const query = {};
    if (q.trim()) {
      const escapedQ = q.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      query.$or = [
        { title: { $regex: escapedQ, $options: 'i' } },
        { tags: { $regex: escapedQ, $options: 'i' } },
      ];
    }

    let sortCriteria = { created_at: -1 };
    if (sort === 'popular') {
      sortCriteria = { like_count: -1 };
    } else if (sort === 'verified') {
      sortCriteria = { is_verified: -1, created_at: -1 };
    }

    const routes = await Route.find(query)
      .sort(sortCriteria)
      .skip(offset)
      .limit(limit)
      .populate('author_id');

    const totalCount = await Route.countDocuments(query);

    // 검색 키워드 트렌드 카운트 업데이트
    if (q.trim()) {
      await TrendingKeyword.findOneAndUpdate(
        { keyword: q.trim() },
        { $inc: { count: 1 }, updated_at: new Date() },
        { upsert: true, new: true }
      );
    }

    return res.json({
      results: routes.map((r) => ({
        id: r._id,
        title: r.title,
        thumbnailUrl: r.items.length > 0 ? r.items[0].photo_url : '',
        author: r.author_id?.nickname || '',
        isVerified: r.is_verified === 1,
        likeCount: r.like_count,
        tags: r.tags || [],
      })),
      totalCount,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '검색 중 오류가 발생했습니다.' },
    });
  }
});

export default router;
