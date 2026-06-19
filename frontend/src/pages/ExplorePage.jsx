import { useState, useEffect, useCallback } from 'react';
import { Search, Map as MapIcon, ChevronRight, MapPin } from 'lucide-react';
import axios from '@/utils/axios.js';
import { useNavigate } from 'react-router-dom';

const ExplorePage = () => {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('popular');
  const [routes, setRoutes] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchType, setSearchType] = useState('general');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const fetchRoutes = useCallback(async (q, s) => {
    try {
      setLoading(true);
      setError(null);
      const res = await axios.get('/search', { params: { q, sort: s, page: 1 } });
      setRoutes(res.data.results || []);
      setSearchType(res.data.searchType || 'general');
      setTotalCount(res.data.totalCount || 0);
    } catch (err) {
      console.error('Failed to fetch routes:', err);
      if (err.response?.status === 401) {
        localStorage.removeItem('accessToken');
        navigate('/login');
      } else {
        setError('아직 등록된 루트가 없어요 T.T');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // 검색어 디바운스
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRoutes(query, sort);
    }, 400);
    return () => clearTimeout(timer);
  }, [query, sort, fetchRoutes]);

  const renderHeaderTitle = () => {
    if (!query) return '인기 루트';

    if (searchType === 'hashtag') {
      return (
        <span className="inline-flex items-center gap-1.5">
          <Hash size={20} className="text-p600" />
          {query.slice(1)}
        </span>
      );
    }
    if (searchType === 'user') {
      return (
        <span className="inline-flex items-center gap-1.5">
          <User size={20} className="text-p600" />
          {query.slice(1)}
        </span>
      );
    }
    return `"${query}" 검색 결과`;
  };

  return (
    <div className="flex flex-col min-h-screen bg-white pb-32 lg:pb-10">
      {/* 검색 헤더 */}
      <header className="px-6 py-6 space-y-4 lg:py-12 lg:px-10">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black text-m900 tracking-tighter lg:text-5xl">Explore</h1>
          <div className="flex bg-m50 rounded-full p-1 lg:hidden">
            <button className="p-2 bg-white rounded-full shadow-sm cursor-pointer">
              <Search size={18} />
            </button>
            <button className="p-2 text-m400 cursor-pointer">
              <MapIcon size={18} />
            </button>
          </div>
        </div>
        <div className="relative max-w-2xl">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-m400" size={20} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="어디로 떠나고 싶으신가요?"
            className="w-full bg-m50/50 border-none rounded-[24px] py-5 pl-14 pr-6 text-base font-medium focus:outline-none focus:ring-4 focus:ring-p100/50 transition-all text-m900 placeholder-m400"
          />
        </div>
      </header>

      {/* 루트 목록 */}
      <main className="px-6 space-y-8 lg:px-10">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-m900 lg:text-2xl lg:font-black tracking-tight">
            {query ? `"${query}" 검색 결과` : '인기 루트'}{' '}
            {!loading && (
              <span className="text-p700">{totalCount > 99 ? '99+' : totalCount}</span>
            )}
          </h2>
          <button
            onClick={() => setSort((s) => (s === 'popular' ? 'latest' : 'popular'))}
            className="text-sm font-bold text-p700 flex items-center hover:bg-p50 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
          >
            {sort === 'popular' ? '인기순' : '최신순'} <ChevronRight size={16} />
          </button>
        </div>

        {/* 로딩 */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 text-m400 gap-3">
            <div className="w-8 h-8 border-4 border-p100 border-t-p600 rounded-full animate-spin" />
            <p className="text-sm font-medium">검색 중...</p>
          </div>
        )}

        {/* 에러 */}
        {error && (
          <div className="text-center py-24 text-m500">
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* 빈 결과 */}
        {!loading && !error && routes.length === 0 && (
          <div className="text-center py-24 text-m400 space-y-3">
            <MapPin size={48} className="mx-auto opacity-30 text-m300" />
            <p className="font-bold text-lg text-m800">검색 결과가 없어요</p>
            <p className="text-sm">다른 검색어를 시도해보세요</p>
          </div>
        )}

        {/* 유저 검색일 때: 프로필 중심 리스트 */}
        {!loading && !error && routes.length > 0 && searchType === 'user' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-10">
            {routes.map((route) => (
              <div
                key={route.id}
                onClick={() => navigate(`/profile/${route.authorId}`)}
                className="flex items-center gap-4 p-4 bg-m50/40 rounded-[24px] cursor-pointer hover:bg-m50 transition-colors"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden border border-white shadow-sm bg-m50 flex items-center justify-center shrink-0">
                  {route.authorImage ? (
                    <img src={route.authorImage} alt={route.author} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-bold text-m500">
                      {route.author?.[0]?.toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-m900 truncate">{route.author}</h3>
                  <p className="text-sm text-m400 truncate">{route.title}</p>
                </div>
              </div>
            ))}
          </div>
        )}


        {/* 루트 카드 그리드 */}
        {!loading && !error && routes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-10 pb-10">
            {routes.map((route) => (
              <div
                key={route.id}
                onClick={() => navigate(`/detail/${route.id}`)}
                className="flex lg:flex-col gap-4 group cursor-pointer bg-white lg:hover:shadow-2xl lg:hover:shadow-p100/30 lg:rounded-[40px] lg:p-4 transition-all duration-500 border border-transparent lg:hover:border-p100/20"
              >
                {/* 썸네일 */}
                <div className="w-24 h-24 lg:w-full lg:h-64 rounded-[24px] lg:rounded-[32px] overflow-hidden shadow-lg shadow-m100/20 lg:shadow-none shrink-0 bg-m50 flex items-center justify-center">
                  {route.thumbnailUrl ? (
                    <img
                      src={route.thumbnailUrl}
                      alt={route.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                  ) : (
                    <MapPin size={32} className="text-m200" />
                  )}
                </div>

                {/* 텍스트 */}
                <div className="flex flex-col justify-center flex-1 min-w-0 lg:mt-2 lg:px-2">
                  <h3 className="font-bold text-m900 text-lg lg:text-xl leading-tight truncate">
                    {route.title}
                  </h3>
                  {route.tags?.length > 0 && (
                    <p className="text-sm text-p600 font-medium mt-1">
                      {route.tags.map((t) => `#${t}`).join(' ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-m50 overflow-hidden border border-white shadow-sm flex items-center justify-center">
                        {route.authorImage ? (
                          <img src={route.authorImage} alt={route.author} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-bold text-m500">
                            {route.author?.[0]?.toUpperCase() || '?'}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] lg:text-xs font-bold text-m400 uppercase tracking-wider">
                        {route.author}
                      </span>
                    </div>
                    {route.likeCount > 0 && (
                      <span className="text-[11px] lg:text-xs font-bold text-p600">
                        ♥ {route.likeCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ExplorePage;

