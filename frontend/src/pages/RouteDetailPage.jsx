import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Share2, MapPin, Heart, MessageCircle } from 'lucide-react';
import RouteMap from '../components/map/RouteMap';
import api from '@/utils/axios';

const RouteDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFollowingAuthor, toggleFollow } = useState();

  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    const fetchRoute = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/route/${id}`);
        setRoute(res.data);
        setIsLiked(res.data.isLiked);
        setLikeCount(res.data.likes);
      } catch (err) {
        console.error('Failed to fetch route:', err);
        if (err.response?.status === 404) {
          setError('존재하지 않는 게시글입니다.');
        } else {
          setError('게시글을 불러오는 중 오류가 발생했습니다.');
        }
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchRoute();
  }, [id]);

  const handleFollowClick = async () => {
    try {
      setLoading(true);
      if (isFollowingAuthor) {
        await api.delete(`/user/${route.author.id}/follow`);
      } else {
        await api.post(`/user/${route.author.id}/follow`);
      }
      toggleFollow();
    } catch (err) {
      console.error('Follow click failed:', err);
    }
    setLoading(false);
  }

  const handleLikeToggle = async () => {
    try {
      if (isLiked) {
        await api.delete(`/route/${id}/like`);
        setIsLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      } else {
        await api.post(`/route/${id}/like`);
        setIsLiked(true);
        setLikeCount((c) => c + 1);
      }
    } catch (err) {
      console.error('Like toggle failed:', err);
    }
  };

  // 로딩 상태
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white gap-3">
        <div className="w-8 h-8 border-4 border-p100 border-t-p600 rounded-full animate-spin" />
        <p className="text-sm font-medium text-m400">불러오는 중...</p>
      </div>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-white gap-4 px-6">
        <MapPin size={48} className="text-m200" />
        <p className="text-m600 font-medium text-center">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-2 bg-p600 text-white rounded-2xl text-sm font-bold cursor-pointer"
        >
          돌아가기
        </button>
      </div>
    );
  }

  if (!route) return null;

  const nodes = route.routeData?.nodes || [];

  // RouteMap에서 사용하는 points 형식으로 변환
  const mapPoints = nodes.map((node, idx) => ({
    id: `node-${idx}`,
    lat: node.lat,
    lng: node.lng,
    description: node.placeName,
    photoUrl: node.photo,
  }));

  return (
    <div className="flex flex-col min-h-screen bg-white pb-20 overflow-x-hidden">
      {/* 상단 헤더 */}
      <header className="flex items-center justify-between px-6 py-4 sticky top-0 bg-white/80 backdrop-blur-md z-40 border-b border-m100/20">
        <button
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 hover:bg-m50 rounded-full transition-colors cursor-pointer"
        >
          <ChevronLeft size={24} className="text-m800" />
        </button>
        <h1 className="text-lg font-bold tracking-tight text-m900 truncate mx-2">{route.title}</h1>
        <button className="p-2 -mr-2 hover:bg-m50 rounded-full transition-colors cursor-pointer">
          <Share2 size={20} className="text-m800" />
        </button>
      </header>

      <main className="flex-1 space-y-8">
        {/* 상단 지도 영역 */}
        <section className="px-6 mt-2">
          <div className="w-full h-56 rounded-[32px] overflow-hidden shadow-2xl shadow-p100/30 border border-p100/20">
            <RouteMap points={mapPoints} activeIndex={0} />
          </div>
        </section>

        {/* 사용자 정보 섹션 */}
        <section className="flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-m50 rounded-full overflow-hidden border-2 border-white shadow-sm flex items-center justify-center">
              <span className="text-m400 text-lg font-bold">
                {route.author?.nickname?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
            <div>
              <h2 className="font-bold text-m900 leading-tight">{route.author?.nickname || '알 수 없음'}</h2>
              <p className="text-[11px] text-m400 font-medium">
                {route.tags?.length > 0
                  ? route.tags.map((t) => `#${t}`).join(' ')
                  : route.isVerified ? '✓ Verified Route' : 'Route'}
              </p>
            </div>
          </div>
          {route.author?.id !== JSON.parse(localStorage.getItem('user')).id && (
            <button
              onClick={() => toggleFollow(route.author?.id)}
              className={`px-6 py-2 rounded-2xl text-sm font-bold transition-all active:scale-95 cursor-pointer ${isFollowing
                ? 'bg-m50 text-m900 border border-m100/30'
                : 'bg-p600 text-white shadow-lg shadow-p200'
                }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </section>

        {/* 장소 리스트 */}
        {nodes.length > 0 ? (
          <div className="overflow-x-auto scroll-smooth no-scrollbar pb-10 px-6">
            <div className="flex gap-6 snap-x snap-mandatory">
              {nodes.map((node, index) => (
                <section
                  key={index}
                  className="w-[85vw] sm:w-[80vw] lg:w-[500px] flex-shrink-0 snap-center space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-m900 tracking-tight">
                      {index === 0 ? '첫 번째' : index === 1 ? '두 번째' : `${index + 1}번째`} 장소
                    </h3>
                    <div className="bg-p50 text-p700 px-3 py-1 rounded-full flex items-center gap-1.5 border border-p100/20">
                      <MapPin size={12} strokeWidth={3} />
                      <span className="text-[10px] font-black uppercase tracking-wider text-nowrap">
                        Point {index + 1}
                      </span>
                    </div>
                  </div>

                  {/* 이미지 */}
                  <div className="w-full aspect-[3/4] rounded-[25px] overflow-hidden shadow-xl shadow-m100/20">
                    {node.photo ? (
                      <img
                        src={node.photo}
                        alt={node.placeName}
                        className="w-full h-full object-cover"
                        onClick={() => window.open(node.placeUrl, '_blank')}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-m50">
                        <MapPin size={48} className="text-m200" />
                      </div>
                    )}
                  </div>

                  {/* 설명 */}
                  <div className="space-y-4 pt-2">
                    <p className="text-m700 leading-relaxed font-medium">{node.placeName}</p>
                    {route.content && index === 0 && (
                      <p className="text-m500 text-sm leading-relaxed">{route.content}</p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-6 text-center py-12 text-m400">
            <MapPin size={40} className="mx-auto mb-3 text-m200" />
            <p className="text-sm font-medium">등록된 장소가 없습니다.</p>
          </div>
        )}
      </main>

      {/* 데스크톱용 플로팅 액션 바 */}
      <div className="hidden lg:flex fixed bottom-10 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-xl border border-m100/20 shadow-2xl rounded-full px-8 py-4 items-center gap-8 z-50">
        <button
          onClick={handleLikeToggle}
          className={`flex items-center gap-2 font-bold transition-colors cursor-pointer ${isLiked ? 'text-p600' : 'text-m900 hover:text-p600'
            }`}
        >
          <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
          Like {likeCount > 0 && <span className="text-sm text-m500">{likeCount}</span>}
        </button>
        <div className="w-px h-4 bg-m100" />
        <button className="flex items-center gap-2 font-bold text-m900 hover:text-p600 transition-colors cursor-pointer">
          <MessageCircle size={20} /> Comment
        </button>
        <div className="w-px h-4 bg-m100" />
        <button className="flex items-center gap-2 font-bold text-m900 hover:text-p600 transition-colors cursor-pointer">
          <Share2 size={20} /> Share
        </button>
      </div>

      {/* 모바일용 하단 좋아요 버튼 */}
      <div className="lg:hidden fixed bottom-20 right-5 z-50">
        <button
          onClick={handleLikeToggle}
          className={`flex flex-col items-center gap-1 p-3 rounded-full shadow-lg backdrop-blur-md border transition-all active:scale-95 cursor-pointer ${isLiked
            ? 'bg-p600 text-white border-p400'
            : 'bg-white/80 text-m900 border-m100/20'
            }`}
        >
          <Heart size={22} fill={isLiked ? 'currentColor' : 'none'} />
          {likeCount > 0 && <span className="text-[10px] font-black">{likeCount}</span>}
        </button>
      </div>
    </div>
  );
};

export default RouteDetailPage;
