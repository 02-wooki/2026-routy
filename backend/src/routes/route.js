// src/routes/route.js
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { User, Route, Draft, RouteLike, RouteScrap } from '../db/database.js';
import { upload } from '../middleware/imageUpload.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// ─── POST /api/route/draft ─────────────────────────────────────────────────────
router.post('/draft', authenticate, async (req, res) => {
  const { photos, gpsLogUrl } = req.body;

  if (!photos || !Array.isArray(photos) || photos.length === 0) {
    return res.status(400).json({
      error: { code: 'ROUTE_MISSING_PHOTOS', message: '사진 데이터가 필요합니다.' },
    });
  }

  try {
    // 시간 순 정렬
    const sorted = [...photos].sort((a, b) =>
      new Date(a.exif?.time) - new Date(b.exif?.time)
    );

    // 간단한 클러스터링: 1km 이상 떨어진 경우 새 지점으로 분류
    const clusters = [];
    for (const photo of sorted) {
      const { lat, lng, time } = photo.exif || {};
      if (!lat || !lng) continue;

      const last = clusters[clusters.length - 1];
      const dist = last ? haversine(last.lat, last.lng, lat, lng) : Infinity;

      if (!last || dist > 1.0) {
        clusters.push({ lat, lng, time, photos: [photo.id], placeName: `장소 ${clusters.length + 1}` });
      } else {
        last.photos.push(photo.id);
      }
    }

    const suggestedRoute = clusters.map((c) => ({
      placeName: c.placeName,
      photos: c.photos,
      visitTime: c.time,
      isVerified: true,
    }));

    const draftId = uuidv4();
    await Draft.create({
      _id: draftId,
      user_id: req.user.id,
      suggested_route: JSON.stringify(suggestedRoute),
      polyline: gpsLogUrl ?? '',
    });

    return res.status(201).json({
      draftId,
      suggestedRoute,
      polyline: 'encoded_polyline_string',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '드래프트 생성 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/route/upload (S3 이미지 업로드) ──────────────────────────────────
router.post('/upload', authenticate, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: { code: 'UPLOAD_FAILED', message: '업로드할 이미지가 없습니다.' },
    });
  }
  return res.json({
    photoUrl: req.file.location, // S3 업로드 완료 후 이미지 S3 URL 반환
  });
});

// ─── GET /api/route/user/:userId ──────────────────────────────────────────────
// NOTE: 이 라우트는 /:id 보다 먼저 정의해야 충돌하지 않음
router.get('/user/:userId', authenticate, async (req, res) => {
  const { userId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '해당 유저를 찾을 수 없습니다.' },
      });
    }

    const routes = await Route.find({ author_id: userId })
      .sort({ created_at: -1 })
      .skip(offset)
      .limit(limit);

    const posts = routes.map((r) => ({
      id: r._id,
      title: r.title,
      isVerified: r.is_verified === 1,
      likeCount: r.like_count,
      createdAt: r.created_at,
      thumbnailUrl: r.items.length > 0 ? r.items[0].photo_url : null,
    }));

    const totalCount = await Route.countDocuments({ author_id: userId });

    return res.json({ userId, nickname: user.nickname, posts, totalCount, currentPage: page });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '유저의 게시글 목록을 조회하는 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/route ───────────────────────────────────────────────────────────
router.post('/', authenticate, async (req, res) => {
  const { title, content, items, polyline, tags } = req.body;

  if (!title || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: { code: 'ROUTE_MISSING_FIELDS', message: '제목과 경로 항목은 필수입니다.' },
    });
  }

  try {
    const routeId = uuidv4();
    const isVerified = polyline ? 1 : 0;

    const routeItems = items.map((item, idx) => ({
      _id: uuidv4(),
      place_name: item.placeName,
      photo_url: item.photoUrl ?? '',
      comment: item.comment ?? '',
      lat: item.lat,
      lng: item.lng,
      order_index: idx,
    }));

    await Route.create({
      _id: routeId,
      author_id: req.user.id,
      title,
      content: content ?? '',
      polyline: polyline ?? '',
      is_verified: isVerified,
      tags: tags ?? [],
      items: routeItems,
    });

    return res.status(201).json({
      message: '게시글이 등록되었습니다.',
      route: { id: routeId, isVerified: !!isVerified },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '게시글 등록 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/route/:id ────────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const route = await Route.findById(req.params.id).populate('author_id');

    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '존재하지 않는 게시글입니다.' },
      });
    }

    const sortedItems = [...route.items].sort((a, b) => a.order_index - b.order_index);
    const nodes = sortedItems.map((item) => ({
      placeName: item.place_name,
      photo: item.photo_url,
      lat: item.lat,
      lng: item.lng,
    }));

    const isLiked = !!(await RouteLike.findOne({ user_id: req.user.id, route_id: route._id }));

    return res.json({
      id: route._id,
      author: { id: route.author_id?._id, nickname: route.author_id?.nickname },
      title: route.title,
      content: route.content,
      isVerified: route.is_verified === 1,
      likes: route.like_count,
      isLiked,
      tags: route.tags,
      createdAt: route.created_at,
      routeData: { nodes, polyline: route.polyline },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '게시글 조회 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/route/:id/like ──────────────────────────────────────────────────
router.post('/:id/like', authenticate, async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '존재하지 않는 게시글입니다.' },
      });
    }

    const alreadyLiked = await RouteLike.findOne({ user_id: req.user.id, route_id: route._id });

    if (!alreadyLiked) {
      await RouteLike.create({ user_id: req.user.id, route_id: route._id });
      route.like_count += 1;
      await route.save();
    }

    return res.json({ message: '좋아요가 처리되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '좋아요 처리 중 오류가 발생했습니다.' },
    });
  }
});

// ─── DELETE /api/route/:id/like ────────────────────────────────────────────────
router.delete('/:id/like', authenticate, async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '존재하지 않는 게시글입니다.' },
      });
    }

    const liked = await RouteLike.findOneAndDelete({ user_id: req.user.id, route_id: route._id });

    if (liked) {
      route.like_count = Math.max(0, route.like_count - 1);
      await route.save();
    }

    return res.json({ message: '좋아요가 취소되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '좋아요 취소 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/route/:id/scrap ─────────────────────────────────────────────────
router.post('/:id/scrap', authenticate, async (req, res) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '존재하지 않는 게시글입니다.' },
      });
    }

    await RouteScrap.findOneAndUpdate(
      { user_id: req.user.id, route_id: route._id },
      { original_draft_id: route.draft_id ?? null },
      { upsert: true, new: true }
    );

    return res.json({ message: '동선이 내 보관함에 저장되었습니다.', originalDraftId: route.draft_id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '동선 스크랩 중 오류가 발생했습니다.' },
    });
  }
});

// ─── 유틸: Haversine 거리 계산 (km) ────────────────────────────────────────────
function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default router;
