// src/routes/explore.js
import { Router } from 'express';
import { Route, TrendingKeyword, Badge } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// ─── GET /api/explore/map ──────────────────────────────────────────────────────
router.get('/map', authenticate, async (req, res) => {
  const { swLat, swLng, neLat, neLng } = req.query;

  if (!swLat || !swLng || !neLat || !neLng) {
    return res.status(400).json({
      error: { code: 'EXPLORE_MISSING_BOUNDS', message: '지도 영역 좌표(swLat, swLng, neLat, neLng)가 필요합니다.' },
    });
  }

  try {
    const sw = { lat: parseFloat(swLat), lng: parseFloat(swLng) };
    const ne = { lat: parseFloat(neLat), lng: parseFloat(neLng) };

    // route_items의 좌표가 bounding box 안에 포함되는 route 조회 (Aggregation Pipeline)
    const routes = await Route.aggregate([
      {
        $project: {
          title: 1,
          items: 1,
          thumbnailUrl: { $arrayElemAt: ['$items.photo_url', 0] },
        },
      },
      { $unwind: '$items' },
      {
        $match: {
          'items.lat': { $gte: sw.lat, $lte: ne.lat },
          'items.lng': { $gte: sw.lng, $lte: ne.lng },
        },
      },
      {
        $project: {
          id: '$_id',
          title: 1,
          lat: '$items.lat',
          lng: '$items.lng',
          thumbnailUrl: 1,
        },
      },
      {
        $group: {
          _id: { id: '$id', lat: '$lat', lng: '$lng' },
          title: { $first: '$title' },
          thumbnailUrl: { $first: '$thumbnailUrl' },
        },
      },
      {
        $project: {
          _id: 0,
          id: '$_id.id',
          title: 1,
          lat: '$_id.lat',
          lng: '$_id.lng',
          thumbnailUrl: 1,
        },
      },
      { $limit: 100 },
    ]);

    // 근접 경도/위도로 그룹 클러스터링 (0.05도 단위 격자)
    const clusterMap = {};
    for (const route of routes) {
      const gridLat = Math.round(route.lat / 0.05) * 0.05;
      const gridLng = Math.round(route.lng / 0.05) * 0.05;
      const key = `${gridLat}_${gridLng}`;

      if (!clusterMap[key]) {
        clusterMap[key] = {
          id: `cluster-${key}`,
          center: { lat: gridLat, lng: gridLng },
          routeCount: 0,
          representativePost: null,
        };
      }
      clusterMap[key].routeCount++;
      if (!clusterMap[key].representativePost) {
        clusterMap[key].representativePost = {
          id: route.id,
          title: route.title,
          thumbnailUrl: route.thumbnailUrl,
        };
      }
    }

    return res.json({ clusters: Object.values(clusterMap) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '지도 데이터 조회 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/explore/trending ─────────────────────────────────────────────────
router.get('/trending', authenticate, async (req, res) => {
  try {
    const trending = await TrendingKeyword.find({})
      .sort({ count: -1 })
      .limit(10);
    const trendingKeywords = trending.map((r) => r.keyword);

    const badges = await Badge.find({}).limit(5);
    const recommendedBadges = badges.map((b) => ({
      badgeName: b.name,
      description: b.description,
      relatedRouteCount: b.related_route_count,
    }));

    return res.json({ trendingKeywords, recommendedBadges });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '인기 데이터 조회 중 오류가 발생했습니다.' },
    });
  }
});

export default router;
