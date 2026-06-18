// src/db/database.js
import mongoose from 'mongoose';

// ─── MongoDB 연결 설정 ────────────────────────────────────────────────────────
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/routy';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`🍃 Connected to MongoDB: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

// ─── 스키마 및 모델 정의 ───────────────────────────────────────────────────────

// 1. User
const UserSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // uuidv4
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  nickname: { type: String, required: true },
  profile_image: { type: String, default: null },
  bio: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

export const User = mongoose.model('User', UserSchema);

// 2. Follow
const FollowSchema = new mongoose.Schema({
  follower_id: { type: String, ref: 'User', required: true },
  following_id: { type: String, ref: 'User', required: true },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

FollowSchema.index({ follower_id: 1, following_id: 1 }, { unique: true });
export const Follow = mongoose.model('Follow', FollowSchema);

// 3. RefreshToken
const RefreshTokenSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // token string
  user_id: { type: String, ref: 'User', required: true },
  expires_at: { type: Date, required: true }
}, { versionKey: false });

export const RefreshToken = mongoose.model('RefreshToken', RefreshTokenSchema);

// 4. Route & RouteItem
const RouteItemSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // uuidv4
  place_name: { type: String, required: true },
  photo_url: { type: String, default: '' },
  comment: { type: String, default: '' },
  lat: { type: Number },
  lng: { type: Number },
  order_index: { type: Number, default: 0 }
}, { versionKey: false });

const RouteSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // uuidv4
  author_id: { type: String, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, default: '' },
  polyline: { type: String, default: '' },
  is_verified: { type: Number, default: 0 },
  like_count: { type: Number, default: 0 },
  tags: { type: [String], default: [] },
  draft_id: { type: String, default: null },
  items: [RouteItemSchema],
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

export const Route = mongoose.model('Route', RouteSchema);

// 5. RouteLike
const RouteLikeSchema = new mongoose.Schema({
  user_id: { type: String, ref: 'User', required: true },
  route_id: { type: String, ref: 'Route', required: true },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

RouteLikeSchema.index({ user_id: 1, route_id: 1 }, { unique: true });
export const RouteLike = mongoose.model('RouteLike', RouteLikeSchema);

// 6. RouteScrap
const RouteScrapSchema = new mongoose.Schema({
  user_id: { type: String, ref: 'User', required: true },
  route_id: { type: String, ref: 'Route', required: true },
  original_draft_id: { type: String, default: null },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

RouteScrapSchema.index({ user_id: 1, route_id: 1 }, { unique: true });
export const RouteScrap = mongoose.model('RouteScrap', RouteScrapSchema);

// 7. Comment
const CommentSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // uuidv4
  route_id: { type: String, ref: 'Route', required: true },
  author_id: { type: String, ref: 'User', required: true },
  content: { type: String, required: true },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

export const Comment = mongoose.model('Comment', CommentSchema);

// 8. Draft
const DraftSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // uuidv4
  user_id: { type: String, ref: 'User', required: true },
  suggested_route: { type: String, required: true }, // JSON stringified
  polyline: { type: String, default: '' },
  created_at: { type: Date, default: Date.now }
}, { versionKey: false });

export const Draft = mongoose.model('Draft', DraftSchema);

// 9. TrendingKeyword
const TrendingKeywordSchema = new mongoose.Schema({
  keyword: { type: String, unique: true, required: true },
  count: { type: Number, default: 1 },
  updated_at: { type: Date, default: Date.now }
}, { versionKey: false });

export const TrendingKeyword = mongoose.model('TrendingKeyword', TrendingKeywordSchema);

// 10. Badge
const BadgeSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  related_route_count: { type: Number, default: 0 }
}, { versionKey: false });

export const Badge = mongoose.model('Badge', BadgeSchema);

// 11. UserBadge
const UserBadgeSchema = new mongoose.Schema({
  user_id: { type: String, ref: 'User', required: true },
  badge_id: { type: String, ref: 'Badge', required: true },
  earned_at: { type: Date, default: Date.now }
}, { versionKey: false });

UserBadgeSchema.index({ user_id: 1, badge_id: 1 }, { unique: true });
export const UserBadge = mongoose.model('UserBadge', UserBadgeSchema);

const db = {
  User,
  Follow,
  RefreshToken,
  Route,
  RouteLike,
  RouteScrap,
  Comment,
  Draft,
  TrendingKeyword,
  Badge,
  UserBadge
};

export default db;
