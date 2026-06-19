import { useRef } from 'react';
import { useRouteStore } from '../../store/useRouteStore';
import { parsePhotos } from '../../utils/exifParser';
import { ImagePlus, MapPin } from 'lucide-react';

const PhotoFeed = () => {
  const { points, activeIndex, setPoints, setActiveIndex } = useRouteStore();
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    const parsedData = await parsePhotos(fileList);

    if (parsedData.length > 0) {
      // 업로드를 위해 원본 File 객체를 객체에 포함시킵니다.
      const mappedData = parsedData.map((data, index) => {
        const matchingFile = fileList.find(f => f.name === data.description.split('에서')[0]);
        return {
          ...data,
          placeName: `장소 ${points.length + index + 1}`,
          comment: '',
          rawFile: matchingFile || fileList[index],
        };
      });

      setPoints([...points, ...mappedData]);
      if (points.length === 0) {
        setActiveIndex(0);
      }
    } else {
      alert('선택한 사진에서 GPS 정보를 찾을 수 없습니다.');
    }
  };

  const updatePoint = (index, field, value) => {
    const updated = [...points];
    updated[index][field] = value;
    setPoints(updated);
  };

  return (
    <div className="flex flex-col relative">
      {/* 데이터가 없을 때 표시할 빈 화면 */}
      {points.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-m50/30 rounded-[32px] border-2 border-dashed border-m100/40">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
            <ImagePlus className="text-p600 w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-m800">나의 여행 기록하기</h3>
          <p className="text-m500 text-sm mt-2 mb-6 px-10 leading-relaxed">
            GPS 정보가 포함된 사진을 업로드하면<br />자동으로 멋진 동선이 만들어집니다.
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-m950 text-white px-8 py-3 rounded-2xl font-bold active:scale-95 transition-all cursor-pointer hover:bg-m900 shadow-lg shadow-m100/30"
          >
            사진 선택하기
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* 현재 활성화된 장소 정보 */}
          <div className="space-y-6">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-p700 uppercase tracking-widest">
                POINT {activeIndex + 1} OF {points.length}
              </span>
              <input
                type="text"
                value={points[activeIndex].placeName || ''}
                onChange={(e) => updatePoint(activeIndex, 'placeName', e.target.value)}
                placeholder="장소명 입력 (예: 시부야 스크램블)"
                className="text-2xl font-black text-m900 bg-transparent border-b border-m100/30 focus:border-p600 outline-none pb-1 w-full"
              />
            </div>

            {/* 가로 스크롤 사진 캐러셀 */}
            <div
              className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-6 px-6 gap-4"
              onScroll={(e) => {
                const target = e.currentTarget;
                const index = Math.round(target.scrollLeft / target.clientWidth);
                if (index >= 0 && index < points.length && index !== activeIndex) {
                  setActiveIndex(index);
                }
              }}
            >
              {points.map((point, idx) => (
                <div
                  key={point.id}
                  className="min-w-[85%] aspect-[4/5] snap-center relative"
                >
                  <div className={`w-full h-full rounded-[32px] overflow-hidden shadow-xl transition-all duration-300 ${idx === activeIndex ? 'scale-100 shadow-p100/15' : 'scale-95 opacity-60'
                    }`}>
                    <img
                      src={point.photoUrl}
                      alt={point.description}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-6 left-6">
                      <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full flex items-center shadow-sm border border-white/20">
                        <MapPin className="w-4 h-4 text-p600 mr-2" />
                        <span className="text-xs font-black text-m800 uppercase tracking-wider">GPS Verified</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* 추가 업로드 카드 */}
              <div className="min-w-[40%] aspect-[4/5] snap-center flex items-center justify-center">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-16 h-16 bg-m50 rounded-full flex items-center justify-center text-m300 hover:text-p600 hover:bg-white hover:shadow-lg transition-all border border-m100/20 cursor-pointer"
                >
                  <ImagePlus size={24} />
                </button>
              </div>
            </div>

            {/* 설명 텍스트 영역 */}
            <div className="space-y-4">
              <textarea
                value={points[activeIndex].comment || ''}
                onChange={(e) => updatePoint(activeIndex, 'comment', e.target.value)}
                placeholder="이 장소에서 보낸 특별한 시간을 자유롭게 기록해 보세요..."
                rows={3}
                className="w-full bg-m50/20 border border-m100/30 rounded-2xl p-4 text-m800 placeholder-m400 focus:outline-none focus:border-p600 transition-all font-medium text-sm leading-relaxed resize-none"
              />
              <div className="flex items-center gap-1.5 justify-center">
                {points.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIndex(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${i === activeIndex ? 'w-6 bg-p600' : 'w-1.5 bg-m100'
                      }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 숨겨진 파일 입력 필드 */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        accept="image/*"
        className="hidden"
      />
    </div>
  );
};

export default PhotoFeed;

