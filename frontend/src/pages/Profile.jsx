// src/pages/Profile.jsx
import { useState, useEffect, useRef } from 'react';
import { LogOut, Camera, MapPin, Users, UserPlus, Edit3, Check, X, ChevronLeft } from 'lucide-react';
import api from '@/utils/axios';
import { useNavigate, useParams } from 'react-router-dom';

const Profile = () => {
    const { id } = useParams();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [isEditing, setIsEditing] = useState(false);
    const [editNickname, setEditNickname] = useState('');
    const [editBio, setEditBio] = useState('');
    const [saving, setSaving] = useState(false);

    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef(null);

    const [myPosts, setMyPosts] = useState([]);
    const [postsLoading, setPostsLoading] = useState(true);

    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    const [isMyProfile, setIsMyProfile] = useState(false);

    const navigate = useNavigate();

    // 1. 항상 내 정보(/user / me)를 먼저 가져와서 내 ID를 확보
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true);

                const meRes = await api.get('/user/me');

                const selfTarget = !id || id === meRes.data.id;
                setIsMyProfile(selfTarget);

                if (selfTarget) {
                    setUser(meRes.data);
                    setEditNickname(meRes.data.nickname);
                    setEditBio(meRes.data.bio || '');
                } else {
                    const res = await api.get(`/user/${id}`);
                    setUser(res.data);
                    setIsFollowing(res.data.isFollowing);
                }
            } catch (err) {
                console.error('Failed to fetch profile:', err);
                if (err.response?.status === 404) {
                    setError('존재하지 않는 사용자입니다.');
                } else {
                    setError('프로필을 불러오는 중 오류가 발생했습니다.');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [id]);

    // 2. 게시글 목록 로드
    useEffect(() => {
        if (!user?.id) return;

        const fetchPosts = async () => {
            try {
                setPostsLoading(true);
                const res = await api.get(`/route/user/${user.id}`);
                setMyPosts(res.data.posts || []);
            } catch (err) {
                console.error('Failed to fetch posts:', err);
            } finally {
                setPostsLoading(false);
            }
        };
        fetchPosts();
    }, [user?.id]);

    // ─── 프로필 수정 ──────────────────────────────────────────────────────────
    const startEditing = () => {
        setEditNickname(user.nickname);
        setEditBio(user.bio || '');
        setIsEditing(true);
    };

    const cancelEditing = () => setIsEditing(false);

    const saveProfile = async () => {
        if (!editNickname.trim()) return;
        try {
            setSaving(true);
            await api.patch('/user/me', {
                nickname: editNickname.trim(),
                bio: editBio.trim(),
            });
            setUser((prev) => ({ ...prev, nickname: editNickname.trim(), bio: editBio.trim() }));
            setIsEditing(false);
        } catch (err) {
            console.error('Failed to update profile:', err);
        } finally {
            setSaving(false);
        }
    };

    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploadingImage(true);
            const formData = new FormData();
            formData.append('image', file);

            const { data } = await api.post('/user/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            await api.patch('/user/me', { profileImage: data.url });
            setUser((prev) => ({ ...prev, profileImage: data.url }));
        } catch (err) {
            console.error('Failed to upload profile image:', err);
        } finally {
            setUploadingImage(false);
            e.target.value = '';
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        navigate('/login');
    };

    // ✅ 타인 팔로우 토글
    const handleFollowToggle = async () => {
        try {
            setFollowLoading(true);
            if (isFollowing) {
                await api.delete(`/user/${id}/follow`);
                setIsFollowing(false);
                setUser((prev) => ({
                    ...prev,
                    stats: { ...prev.stats, followerCount: Math.max(0, prev.stats.followerCount - 1) },
                }));
            } else {
                await api.post(`/user/${id}/follow`);
                setIsFollowing(true);
                setUser((prev) => ({
                    ...prev,
                    stats: { ...prev.stats, followerCount: prev.stats.followerCount + 1 },
                }));
            }
        } catch (err) {
            console.error('Failed to toggle follow:', err);
        } finally {
            setFollowLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-white gap-3">
                <div className="w-8 h-8 border-4 border-p100 border-t-p600 rounded-full animate-spin" />
                <p className="text-sm font-medium text-m400">불러오는 중...</p>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-white gap-4 px-6">
                <MapPin size={48} className="text-m200" />
                <p className="text-m600 font-medium text-center">{error || '프로필을 불러올 수 없습니다.'}</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-screen bg-m50/30 pb-32 lg:pb-10">
            {/* 상단 헤더 */}
            <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-m100/30 px-6 py-4 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    {/* ✅ 타인 프로필일 때만 뒤로가기 표시 */}
                    {!isMyProfile && (
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2 -ml-2 hover:bg-m50 rounded-full transition-colors cursor-pointer"
                        >
                            <ChevronLeft size={22} className="text-m800" />
                        </button>
                    )}
                    <h1 className="text-2xl font-black text-m900 tracking-tighter italic">
                        {isMyProfile ? 'Profile' : user.nickname}
                    </h1>
                </div>
                {/* ✅ 로그아웃은 본인 프로필에서만 */}
                {isMyProfile && (
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 text-sm font-bold text-m400 hover:text-p600 transition-colors cursor-pointer px-3 py-2 rounded-full hover:bg-p50"
                    >
                        <LogOut size={18} />
                        <span className="hidden sm:inline">로그아웃</span>
                    </button>
                )}
            </header>

            <main className="max-w-2xl mx-auto w-full px-6 py-8 space-y-8 lg:py-12">
                {/* 프로필 카드 */}
                <section className="bg-white rounded-[32px] border border-m100/20 shadow-sm p-8 flex flex-col items-center text-center">
                    {/* 프로필 이미지 */}
                    <div className="relative">
                        <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-m50 flex items-center justify-center">
                            {user.profileImage ? (
                                <img src={user.profileImage} alt={user.nickname} className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-3xl font-black text-m400">
                                    {user.nickname?.[0]?.toUpperCase() || '?'}
                                </span>
                            )}
                            {uploadingImage && (
                                <div className="absolute inset-0 bg-m950/40 flex items-center justify-center">
                                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                </div>
                            )}
                        </div>
                        {/* ✅ 사진 변경 버튼은 본인만 */}
                        {isMyProfile && (
                            <>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={uploadingImage}
                                    className="absolute bottom-0 right-0 w-8 h-8 bg-p600 text-white rounded-full flex items-center justify-center shadow-lg shadow-p200 hover:scale-110 transition-transform cursor-pointer disabled:opacity-50"
                                >
                                    <Camera size={14} strokeWidth={2.5} />
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleImageSelect}
                                />
                            </>
                        )}
                    </div>

                    {/* 닉네임 / 자기소개 */}
                    {isMyProfile && isEditing ? (
                        <div className="w-full mt-5 space-y-3">
                            <input
                                type="text"
                                value={editNickname}
                                onChange={(e) => setEditNickname(e.target.value)}
                                placeholder="닉네임"
                                className="w-full text-center bg-m50/50 border-none rounded-2xl py-3 px-4 text-lg font-bold focus:outline-none focus:ring-4 focus:ring-p100/50 transition-all text-m900"
                            />
                            <textarea
                                value={editBio}
                                onChange={(e) => setEditBio(e.target.value)}
                                placeholder="자기소개를 입력하세요"
                                rows={2}
                                className="w-full text-center bg-m50/50 border-none rounded-2xl py-3 px-4 text-sm font-medium resize-none focus:outline-none focus:ring-4 focus:ring-p100/50 transition-all text-m700 placeholder-m400"
                            />
                            <div className="flex justify-center gap-3 pt-1">
                                <button
                                    onClick={cancelEditing}
                                    disabled={saving}
                                    className="flex items-center gap-1.5 px-5 py-2 rounded-2xl text-sm font-bold bg-m50 text-m900 border border-m100/30 hover:bg-m100 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    <X size={16} /> 취소
                                </button>
                                <button
                                    onClick={saveProfile}
                                    disabled={saving || !editNickname.trim()}
                                    className="flex items-center gap-1.5 px-5 py-2 rounded-2xl text-sm font-bold bg-p600 text-white shadow-lg shadow-p200 hover:scale-105 transition-transform cursor-pointer disabled:opacity-50 disabled:hover:scale-100"
                                >
                                    {saving ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Check size={16} />
                                    )}
                                    저장
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-5 space-y-2">
                            <div className="flex items-center justify-center gap-2">
                                <h2 className="text-xl font-black text-m900 tracking-tight">{user.nickname}</h2>
                                {isMyProfile && (
                                    <button
                                        onClick={startEditing}
                                        className="text-m400 hover:text-p600 transition-colors cursor-pointer"
                                    >
                                        <Edit3 size={16} />
                                    </button>
                                )}
                            </div>
                            <p className="text-sm text-m500 font-medium max-w-xs">
                                {user.bio || '자기소개가 없습니다.'}
                            </p>

                            {/* ✅ 타인 프로필일 때 팔로우 버튼 */}
                            {!isMyProfile && (
                                <button
                                    onClick={handleFollowToggle}
                                    disabled={followLoading}
                                    className={`mt-2 px-6 py-2 rounded-2xl text-sm font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${isFollowing
                                        ? 'bg-m50 text-m900 border border-m100/30'
                                        : 'bg-p600 text-white shadow-lg shadow-p200'
                                        }`}
                                >
                                    {isFollowing ? 'Following' : 'Follow'}
                                </button>
                            )}
                        </div>
                    )}

                    {/* 배지 (본인 프로필에만 데이터 존재) */}
                    {user.badges?.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-2 mt-5">
                            {user.badges.map((badge, i) => (
                                <span
                                    key={i}
                                    className="text-[11px] font-bold text-p700 bg-p50 px-3 py-1.5 rounded-full border border-p100/30"
                                >
                                    🏅 {badge}
                                </span>
                            ))}
                        </div>
                    )}
                </section>

                {/* 통계 */}
                <section className="grid grid-cols-3 gap-4">
                    <div className="bg-white rounded-[24px] border border-m100/20 shadow-sm py-5 flex flex-col items-center gap-1">
                        <MapPin size={18} className="text-p600" />
                        <span className="text-xl font-black text-m900">{user.stats.postCount}</span>
                        <span className="text-[11px] font-bold text-m400 uppercase tracking-wider">루트</span>
                    </div>
                    <div className="bg-white rounded-[24px] border border-m100/20 shadow-sm py-5 flex flex-col items-center gap-1">
                        <Users size={18} className="text-p600" />
                        <span className="text-xl font-black text-m900">{user.stats.followerCount}</span>
                        <span className="text-[11px] font-bold text-m400 uppercase tracking-wider">팔로워</span>
                    </div>
                    <div className="bg-white rounded-[24px] border border-m100/20 shadow-sm py-5 flex flex-col items-center gap-1">
                        <UserPlus size={18} className="text-p600" />
                        <span className="text-xl font-black text-m900">{user.stats.followingCount}</span>
                        <span className="text-[11px] font-bold text-m400 uppercase tracking-wider">팔로잉</span>
                    </div>
                </section>

                {/* 게시글 목록 */}
                <section className="space-y-4">
                    <h3 className="text-lg font-black text-m900 tracking-tight px-1">
                        {isMyProfile ? 'My Routes' : `${user.nickname}'s Routes`}
                    </h3>

                    {postsLoading && (
                        <div className="flex flex-col items-center justify-center py-16 text-m400 gap-3">
                            <div className="w-6 h-6 border-4 border-p100 border-t-p600 rounded-full animate-spin" />
                            <p className="text-sm font-medium">불러오는 중...</p>
                        </div>
                    )}

                    {!postsLoading && myPosts.length === 0 && (
                        <div className="text-center py-16 text-m400 space-y-2 bg-white rounded-[24px] border border-m100/20">
                            <MapPin size={36} className="mx-auto opacity-30 text-m300" />
                            <p className="font-bold text-m800">
                                {isMyProfile ? '아직 작성한 루트가 없어요' : '작성한 루트가 없어요'}
                            </p>
                            {isMyProfile && <p className="text-sm">첫 번째 루트를 공유해보세요!</p>}
                        </div>
                    )}

                    {!postsLoading && myPosts.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                            {myPosts.map((post) => (
                                <div
                                    key={post.id}
                                    onClick={() => navigate(`/detail/${post.id}`)}
                                    className="aspect-square rounded-[16px] overflow-hidden bg-m50 relative cursor-pointer group"
                                >
                                    {post.thumbnailUrl ? (
                                        <img
                                            src={post.thumbnailUrl}
                                            alt={post.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <MapPin size={24} className="text-m200" />
                                        </div>
                                    )}
                                    {post.isVerified && (
                                        <div className="absolute top-1.5 right-1.5 bg-m950/40 backdrop-blur-sm rounded-full p-1">
                                            <Check size={10} className="text-white" strokeWidth={3} />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Profile;