// src/pages/LikedRoutesPage.jsx
import { useState, useEffect } from 'react';
import { Heart, MapPin, ChevronLeft } from 'lucide-react';
import api from '@/utils/axios';
import { useNavigate } from 'react-router-dom';

const LikedRoutesPage = () => {
    const [routes, setRoutes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchLikedRoutes = async () => {
            try {
                setLoading(true);
                const res = await api.get('/user/likes');
                setRoutes(res.data.results || []);
            } catch (err) {
                console.error('Failed to fetch liked routes:', err);
                setError('보관함을 불러오는 중 오류가 발생했습니다.');
            } finally {
                setLoading(false);
            }
        };
        fetchLikedRoutes();
    }, []);

    const toggleHeart = async (id) => {
        const target = routes.find((r) => r.id === id);
        if (!target) return;

        // 낙관적 업데이트: 좋아요 취소 시 목록에서 바로 제거
        setRoutes((prev) => prev.filter((r) => r.id !== id));

        try {
            await api.delete(`/route/${id}/like`);
        } catch (err) {
            console.error('Failed to toggle heart:', err);
            // 실패 시 롤백 (다시 목록에 추가)
            setRoutes((prev) => [...prev, target]);
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-m50/30 pb-32 lg:pb-10">
            {/* 상단 헤더 */}
            <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-m100/30 px-6 py-4 flex items-center gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="p-2 -ml-2 hover:bg-m50 rounded-full transition-colors cursor-pointer"
                >
                    <ChevronLeft size={24} className="text-m800" />
                </button>
                <h1 className="text-2xl font-black text-m900 tracking-tighter italic">보관함</h1>
            </header>

            {/* 피드 리스트 */}
            <main className="max-w-2xl mx-auto w-full py-6 space-y-8 lg:py-10">
                {loading && (
                    <div className="flex flex-col items-center justify-center py-24 text-m400 gap-3">
                        <div className="w-8 h-8 border-4 border-p100 border-t-p600 rounded-full animate-spin" />
                        <p className="text-sm font-medium">불러오는 중...</p>
                    </div>
                )}

                {error && (
                    <div className="text-center py-24 text-m500">
                        <p className="font-medium">{error}</p>
                    </div>
                )}

                {!loading && !error && routes.length === 0 && (
                    <div className="text-center py-24 text-m400 space-y-3">
                        <Heart size={48} className="mx-auto opacity-30 text-m300" />
                        <p className="font-bold text-lg text-m800">아직 좋아요한 루트가 없어요</p>
                        <p className="text-sm">마음에 드는 루트에 하트를 눌러보세요!</p>
                    </div>
                )}

                {!loading && routes.map((route) => (
                    <article key={route.id} className="bg-white lg:rounded-[32px] lg:border border-m100/20 overflow-hidden lg:shadow-sm">
                        {/* 게시자 정보 */}
                        <div className="px-5 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full overflow-hidden border border-m100/20 shadow-sm bg-m50 flex items-center justify-center">
                                    {route.authorImage ? (
                                        <img src={route.authorImage} alt={route.author} className="w-full h-full object-cover" />
                                    ) : (
                                        <span className="text-m400 text-lg font-bold">
                                            {route.author?.[0]?.toUpperCase() || '?'}
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-bold text-sm text-m900 leading-none">{route.author}</h3>
                                    <p className="text-[11px] text-m400 font-medium mt-1">
                                        {route.tags?.length > 0 ? route.tags.map(t => `#${t}`).join(' ') : '@routy'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* 이미지 영역 */}
                        <div
                            onClick={() => navigate(`/detail/${route.id}`)}
                            className="aspect-[4/5] relative bg-m50 group cursor-pointer overflow-hidden"
                        >
                            {route.thumbnailUrl ? (
                                <img
                                    src={route.thumbnailUrl}
                                    alt={route.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-m50">
                                    <MapPin size={48} className="text-m200" />
                                </div>
                            )}
                            <div className="absolute top-4 right-4">
                                <div className="bg-m950/20 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/20">
                                    <MapPin size={14} className="text-white" />
                                    <span className="text-[11px] font-bold text-white uppercase tracking-wider">
                                        {route.isVerified ? '✓ Verified' : 'Route'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* 액션 버튼 */}
                        <div className="px-5 py-4 flex items-center justify-between">
                            <button
                                className="text-p600 hover:scale-110 transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer"
                                onClick={() => toggleHeart(route.id)}
                            >
                                <Heart size={26} fill="currentColor" />
                                {route.likeCount > 0 && (
                                    <span className="text-sm font-bold text-m500">{route.likeCount}</span>
                                )}
                            </button>
                            <button
                                onClick={() => navigate(`/detail/${route.id}`)}
                                className="flex items-center gap-1.5 text-p700 font-black text-xs uppercase tracking-tighter px-3 py-1 bg-p50 rounded-full hover:bg-p100 transition-colors cursor-pointer"
                            >
                                <MapPin size={12} strokeWidth={3} />
                                <span>View Route</span>
                            </button>
                        </div>

                        {/* 텍스트 내용 */}
                        <div className="px-5 pb-6 space-y-2">
                            <h4 className="font-black text-m900 tracking-tight text-lg">{route.title}</h4>
                            {route.tags?.length > 0 && (
                                <p className="text-sm text-p600 font-medium">
                                    {route.tags.map(t => `#${t}`).join(' ')}
                                </p>
                            )}
                        </div>
                    </article>
                ))}
            </main>
        </div>
    );
};

export default LikedRoutesPage;