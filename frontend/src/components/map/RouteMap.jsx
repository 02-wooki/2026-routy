import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleMap, useJsApiLoader } from '@react-google-maps/api';
import { useRouteStore } from '../../store/useRouteStore';
import { Map as MapIcon, Loader2 } from 'lucide-react';

const containerStyle = { width: '100%', height: '100%' };
const LIBRARIES = ['marker']; // AdvancedMarkerElement 사용을 위해 필요

const mapOptions = {
  disableDefaultUI: true,
  gestureHandling: 'greedy',
  mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID, // Google Cloud Console에서 발급
};

const RouteMap = ({ points: propPoints, activeIndex: propActiveIndex }) => {
  const { points: storePoints, activeIndex: storeActiveIndex } = useRouteStore();
  const points = propPoints ?? storePoints;
  const activeIndex = propActiveIndex ?? storeActiveIndex;
  const [map, setMap] = useState(null);
  const markersRef = useRef([]);
  const polylineRef = useRef(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries: LIBRARIES,
  });

  const onUnmount = useCallback(() => setMap(null), []);

  // 마커 및 폴리라인 렌더링
  useEffect(() => {
    if (!map || points.length === 0) return;

    // 기존 마커 제거
    markersRef.current.forEach((m) => (m.map = null));
    markersRef.current = [];

    // AdvancedMarkerElement 생성
    points.forEach((point, index) => {
      const dot = document.createElement('div');
      const isActive = index === activeIndex;
      dot.style.cssText = `
        width: ${isActive ? '18px' : '12px'};
        height: ${isActive ? '18px' : '12px'};
        background: ${isActive ? '#ef4444' : '#3b82f6'};
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      `;

      const marker = new window.google.maps.marker.AdvancedMarkerElement({
        map,
        position: { lat: point.lat, lng: point.lng },
        content: dot,
        zIndex: isActive ? 100 : 1,
      });
      markersRef.current.push(marker);
    });

    // 폴리라인
    if (polylineRef.current) polylineRef.current.setMap(null);
    polylineRef.current = new window.google.maps.Polyline({
      path: points.map((p) => ({ lat: p.lat, lng: p.lng })),
      strokeColor: '#3b82f6',
      strokeOpacity: 0.8,
      strokeWeight: 4,
      map,
    });

    // 전체 범위 맞추기
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend({ lat: p.lat, lng: p.lng }));
    map.fitBounds(bounds);
  }, [map, points, activeIndex]);

  // activeIndex 변경 시 지도 이동
  useEffect(() => {
    if (map && points[activeIndex]) {
      map.panTo({ lat: points[activeIndex].lat, lng: points[activeIndex].lng });
      map.setZoom(16);
    }
  }, [activeIndex, map, points]);

  if (loadError) return (
    <div className="w-full h-full bg-red-50 flex flex-col items-center justify-center text-red-400 p-4 text-center">
      <p>지도 로드 중 오류가 발생했습니다.<br />API 키를 확인해 주세요.</p>
    </div>
  );

  if (!isLoaded) return (
    <div className="w-full h-full bg-slate-50 flex items-center justify-center">
      <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
    </div>
  );

  if (points.length === 0) return (
    <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center text-slate-400">
      <MapIcon size={48} strokeWidth={1} className="mb-2 opacity-50" />
      <p className="text-sm font-medium">지도를 생성하려면 사진을 업로드하세요</p>
    </div>
  );

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={{ lat: points[0].lat, lng: points[0].lng }}
      zoom={13}
      onLoad={setMap}
      onUnmount={onUnmount}
      options={mapOptions}
    />
  );
};

export default RouteMap;