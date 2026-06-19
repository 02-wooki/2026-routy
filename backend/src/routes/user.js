// src/routes/user.js
import { Router } from 'express';
import { User, Follow, Route, RouteLike, UserBadge } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';
import { uploadProfileImage } from '../middleware/imageUpload.js';

const router = Router();

// ─── GET /api/user/me ──────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({
        error: { code: 'AUTH_USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
      });
    }

    const postCount = await Route.countDocuments({ author_id: user._id });
    const followerCount = await Follow.countDocuments({ following_id: user._id });
    const followingCount = await Follow.countDocuments({ follower_id: user._id });

    const userBadges = await UserBadge.find({ user_id: user._id }).populate('badge_id');
    const badges = userBadges.map((ub) => ub.badge_id?.name).filter(Boolean);

    return res.json({
      id: user._id,
      email: user.email,
      nickname: user.nickname,
      profileImage: user.profile_image,
      bio: user.bio,
      stats: { postCount, followerCount, followingCount },
      badges,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '내 프로필을 조회하는 중 오류가 발생했습니다.' },
    });
  }
});

// ─── PATCH /api/user/me ────────────────────────────────────────────────────────
router.patch('/me', authenticate, async (req, res) => {
  const { nickname, bio, profileImage } = req.body;
  if (!nickname && bio === undefined && !profileImage) {
    return res.status(400).json({
      error: { code: 'USER_NO_UPDATE_DATA', message: '수정할 데이터를 입력해 주세요.' },
    });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
      });
    }

    user.nickname = nickname ?? user.nickname;
    user.bio = bio ?? user.bio;
    user.profile_image = profileImage ?? user.profile_image;
    await user.save();

    return res.json({ message: '프로필이 수정되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '프로필 수정 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/user/likes ───────────────────────────────────────────────────
router.get('/likes', authenticate, async (req, res) => {
  const { page = '1' } = req.query;
  const pageNum = parseInt(page) || 1;
  const limit = 10;
  const offset = (pageNum - 1) * limit;

  try {
    // 1. 현재 유저가 좋아요한 RouteLike 목록 조회 (최신순)
    const likes = await RouteLike.find({ user_id: req.user.id })
      .sort({ created_at: -1 })
      .skip(offset)
      .limit(limit);

    const routeIds = likes.map((l) => l.route_id);

    // 2. 해당 route_id들의 실제 Route 데이터 조회
    const routes = await Route.find({ _id: { $in: routeIds } }).populate('author_id');

    // 3. 좋아요 시각 순서를 유지하기 위해 routeIds 순서대로 재정렬
    const routeMap = new Map(routes.map((r) => [r._id, r]));
    const orderedRoutes = routeIds
      .map((id) => routeMap.get(id))
      .filter(Boolean); // 삭제된 route는 제외

    const totalCount = await RouteLike.countDocuments({ user_id: req.user.id });

    return res.json({
      results: orderedRoutes.map((r) => ({
        id: r._id,
        title: r.title,
        thumbnailUrl: r.items.length > 0 ? r.items[0].photo_url : '',
        author: r.author_id?.nickname || '',
        authorId: r.author_id?._id || '',
        authorImage: r.author_id?.profile_image || null,
        isVerified: r.is_verified === 1,
        likeCount: r.like_count,
        tags: r.tags || [],
        isLiked: true, // 보관함은 전부 좋아요한 것이므로 항상 true
      })),
      totalCount,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '보관함을 불러오는 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/user/upload ─────────────────────────────────────────────────
router.post('/upload', authenticate, uploadProfileImage.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: { code: 'UPLOAD_NO_FILE', message: '업로드할 이미지가 없습니다.' },
      });
    }

    return res.json({ url: req.file.location });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '이미지 업로드 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/user/:id ─────────────────────────────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '존재하지 않는 사용자입니다.' },
      });
    }

    const postCount = await Route.countDocuments({ author_id: target._id });
    const followerCount = await Follow.countDocuments({ following_id: target._id });
    const followingCount = await Follow.countDocuments({ follower_id: target._id });
    const isFollowing = !!(await Follow.findOne({ follower_id: req.user.id, following_id: target._id }));

    return res.json({
      id: target._id,
      nickname: target.nickname,
      profileImage: target.profile_image,
      bio: target.bio,
      isFollowing,
      stats: { postCount, followerCount, followingCount },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '사용자 프로필을 조회하는 중 오류가 발생했습니다.' },
    });
  }
});

// ─── POST /api/user/:id/follow ─────────────────────────────────────────────────
router.post('/:id/follow', authenticate, async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '대상 사용자를 찾을 수 없습니다.' },
      });
    }
    if (target._id === req.user.id) {
      return res.status(400).json({
        error: { code: 'USER_SELF_FOLLOW', message: '자기 자신을 팔로우할 수 없습니다.' },
      });
    }

    await Follow.findOneAndUpdate(
      { follower_id: req.user.id, following_id: target._id },
      {},
      { upsert: true, new: true }
    );
    return res.json({ message: '팔로우 처리가 완료되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '팔로우 처리 중 오류가 발생했습니다.' },
    });
  }
});

// ─── DELETE /api/user/:id/follow ───────────────────────────────────────────────
router.delete('/:id/follow', authenticate, async (req, res) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '대상 사용자를 찾을 수 없습니다.' },
      });
    }

    await Follow.findOneAndDelete({ follower_id: req.user.id, following_id: target._id });
    return res.json({ message: '언팔로우 처리가 완료되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '언팔로우 처리 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/user/:id/followers ──────────────────────────────────────────────
router.get('/:id/followers', authenticate, async (req, res) => {
  try {
    const follows = await Follow.find({ following_id: req.params.id }).populate('follower_id');
    const users = follows.map((f) => ({
      id: f.follower_id?._id,
      nickname: f.follower_id?.nickname,
      profileImage: f.follower_id?.profile_image,
    })).filter(u => u.id);

    return res.json({ users, total: users.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '팔로워 목록 조회 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/user/:id/following ──────────────────────────────────────────────
router.get('/:id/following', authenticate, async (req, res) => {
  try {
    const follows = await Follow.find({ follower_id: req.params.id }).populate('following_id');
    const users = follows.map((f) => ({
      id: f.following_id?._id,
      nickname: f.following_id?.nickname,
      profileImage: f.following_id?.profile_image,
    })).filter(u => u.id);

    return res.json({ users, total: users.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '팔로잉 목록 조회 중 오류가 발생했습니다.' },
    });
  }
});

export default router;
