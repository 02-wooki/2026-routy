// src/routes/comment.js
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Route, User, Comment } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// ─── POST /api/comment ─────────────────────────────────────────────────────────
router.post('/', authenticate, async (req, res) => {
  const { routeId, content } = req.body;

  if (!routeId || !content || content.trim() === '') {
    return res.status(400).json({
      error: { code: 'COMMENT_MISSING_FIELDS', message: '게시물 ID와 내용은 필수입니다.' },
    });
  }

  try {
    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '존재하지 않는 게시물입니다.' },
      });
    }

    const author = await User.findById(req.user.id);
    if (!author) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: '존재하지 않는 사용자입니다.' },
      });
    }

    const commentId = uuidv4();
    const comment = await Comment.create({
      _id: commentId,
      route_id: routeId,
      author_id: req.user.id,
      content: content.trim(),
    });

    return res.status(201).json({
      message: '댓글이 등록되었습니다.',
      comment: {
        id: comment._id,
        routeId,
        author: {
          id: author._id,
          nickname: author.nickname,
          profileImage: author.profile_image,
        },
        content: comment.content,
        createdAt: comment.created_at,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '댓글 작성 중 오류가 발생했습니다.' },
    });
  }
});

// ─── GET /api/comment/route/:routeId ──────────────────────────────────────────
router.get('/route/:routeId', authenticate, async (req, res) => {
  try {
    const route = await Route.findById(req.params.routeId);
    if (!route) {
      return res.status(404).json({
        error: { code: 'ROUTE_NOT_FOUND', message: '해당 게시물을 찾을 수 없습니다.' },
      });
    }

    const comments = await Comment.find({ route_id: req.params.routeId })
      .populate('author_id')
      .sort({ created_at: 1 });

    return res.json({
      routeId: req.params.routeId,
      comments: comments.map((c) => ({
        id: c._id,
        author: { nickname: c.author_id?.nickname || '', profileImage: c.author_id?.profile_image || null },
        content: c.content,
        createdAt: c.created_at,
      })),
      totalCount: comments.length,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '댓글 목록을 조회하는 중 오류가 발생했습니다.' },
    });
  }
});

// ─── DELETE /api/comment/:id ───────────────────────────────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({
        error: { code: 'COMMENT_NOT_FOUND', message: '존재하지 않는 댓글입니다.' },
      });
    }

    if (comment.author_id !== req.user.id) {
      return res.status(401).json({
        error: { code: 'COMMENT_UNAUTHORIZED', message: '본인이 작성한 댓글만 삭제할 수 있습니다.' },
      });
    }

    await Comment.findByIdAndDelete(req.params.id);
    return res.json({ message: '댓글이 삭제되었습니다.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: '댓글 삭제 중 오류가 발생했습니다.' },
    });
  }
});

export default router;
