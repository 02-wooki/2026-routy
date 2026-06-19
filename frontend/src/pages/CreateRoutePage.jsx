import { useState } from 'react';
import RouteMap from '../components/map/RouteMap';
import PhotoFeed from '../components/feed/PhotoFeed';
import { ChevronLeft, Upload, Loader2 } from 'lucide-react';
import { useRouteStore } from '../store/useRouteStore';
import axios from '@/utils/axios.js';
import { useNavigate } from 'react-router-dom';

const CreateRoutePage = () => {
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const { points, setPoints } = useRouteStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUploadRoute = async () => {
    if (!title.trim()) {
      alert('루트 제목을 입력해주세요.');
      return;
    }
    if (points.length === 0) {
      alert('최소 한 개 이상의 사진을 업로드해 주세요.');
      return;
    }

    try {
      setLoading(true);
      const itemsPayload = [];

      // 각 포인트의 이미지를 순차적으로 S3 업로드 처리
      for (const point of points) {
        let photoUrl = point.photoUrl;

        // Blob URL이고 원본 File 객체가 있다면 백엔드에 전송하여 S3 업로드
        if (point.rawFile && photoUrl.startsWith('blob:')) {
          const formData = new FormData();
          formData.append('image', point.rawFile);

          const uploadRes = await axios.post('/route/upload', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          photoUrl = uploadRes.data.photoUrl;
        }

        itemsPayload.push({
          placeName: point.placeName || point.description.split('에서')[0],
          photoUrl: photoUrl,
          comment: point.comment || '',
          lat: point.lat,
          lng: point.lng,
        });
      }

      // 태그 가공
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      // 루트 저장 요청
      await axios.post('/route', {
        title,
        content,
        items: itemsPayload,
        tags,
      });

      alert('루트 등록이 완료되었습니다!');
      setPoints([]); // 상태 초기화
      navigate('/');
    } catch (err) {
      console.error('Failed to create route:', err);
      alert(err.response?.data?.error?.message || '루트 등록에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen w-full bg-white pb-32 lg:pb-0">
      {/* 상단 헤더 (모바일) */}
      <header className="flex items-center justify-between px-6 py-4 sticky top-0 bg-white/80 backdrop-blur-md z-40 lg:hidden border-b border-m100/20">
        <button
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 hover:bg-m50 rounded-full transition-colors cursor-pointer"
        >
          <ChevronLeft size={24} className="text-m800" />
        </button>
        <h1 className="text-lg font-bold tracking-tight text-m900">루트 만들기</h1>
        <button
          onClick={handleUploadRoute}
          disabled={loading}
          className="p-2 -mr-2 text-p600 hover:text-p700 disabled:opacity-50 cursor-pointer"
        >
          {loading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
        </button>
      </header>

      <main className="flex-1 lg:flex lg:gap-10 lg:px-10 lg:py-10">
        {/* 왼쪽 섹션: 지도 및 루트 기본정보 입력 */}
        <section className="flex-1 space-y-8 px-6 lg:px-0 lg:max-w-xl lg:sticky lg:top-10 lg:h-fit">
          <div className="hidden lg:flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 bg-m50 hover:bg-m100/30 rounded-2xl transition-colors cursor-pointer"
              >
                <ChevronLeft size={24} className="text-m800" />
              </button>
              <h1 className="text-3xl font-black text-m900 tracking-tighter text-balance">새로운 루트 기록</h1>
            </div>
            <button
              onClick={handleUploadRoute}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-3 bg-p600 text-white rounded-2xl font-black text-sm hover:bg-p700 transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-lg shadow-p200"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>업로드 중...</span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>루트 게시하기</span>
                </>
              )}
            </button>
          </div>

          {/* 인풋 영역 */}
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-lg font-bold text-m500 tracking-wide">루트 제목을 입력하세요</p>
              <input
                type="text"
                placeholder="2박 3일 오사카 벚꽃 여행"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-lg font-bold bg-transparent border-b border-m100/30 focus:border-p600 outline-none pb-2 text-m900 placeholder-m100"
              />
            </div>

            <div className="space-y-2">
              <p className="text-m font-bold text-m500 tracking-wide">이 여정에 대한 전체적인 소개글을 남겨보세요</p>
              <textarea
                placeholder="여정에 관한 정보나 재미있는 에피소드를 적어주세요."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                className="w-full bg-m50/10 border border-m100/30 rounded-2xl p-4 text-m800 placeholder-m200 focus:outline-none focus:border-p600 transition-all font-medium text-sm leading-relaxed resize-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-m font-bold text-m500 tracking-wide">태그를 쉼표(,)로 구분해 입력하세요</p>
              <input
                type="text"
                placeholder="여행, 오사카, 힐링"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full text-sm bg-transparent border-b border-m100/30 focus:border-p600 outline-none pb-2 text-m800 placeholder-m200"
              />
            </div>
          </div>

          <div className="w-full h-48 lg:h-80 rounded-[32px] overflow-hidden shadow-2xl shadow-p100/30 border border-p100/20">
            <RouteMap />
          </div>

          {/* 사용자 정보 섹션 */}
          <div className="flex items-center justify-between bg-m50/20 p-6 rounded-[32px] border border-m100/20">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-m50 rounded-full overflow-hidden border-2 border-white shadow-md flex items-center justify-center">
                {currentUser.profile_image ? (
                  <img
                    src={currentUser.profile_image}
                    alt={currentUser.nickname || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-m500 text-xl font-bold">
                    {currentUser.nickname?.[0]?.toUpperCase() || 'U'}
                  </span>
                )}
              </div>
              <div>
                <h2 className="font-bold text-lg text-m900 leading-tight">
                  {currentUser.nickname || '사용자'}
                </h2>
                <p className="text-xs text-m400 font-bold uppercase tracking-wider mt-0.5">
                  @{currentUser.username || 'routy'} · 내 루트 기록 중
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 오른쪽 섹션: 사진 피드 */}
        <section className="flex-1 mt-8 lg:mt-0 px-6 lg:px-0">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-m900 lg:text-2xl lg:font-black tracking-tight">여정 기록</h2>
          </div>
          <PhotoFeed />
        </section>
      </main>
    </div>
  );
};

export default CreateRoutePage;
