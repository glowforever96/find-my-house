"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { SeoulDistrict } from "@/types/naver";
import { formatKoreanPrice } from "@/lib/seoul-districts";

interface DistrictMapData {
  district: SeoulDistrict;
  avgPrice: number;
  complexCount: number;
  isLoading: boolean;
}

interface SeoulMapProps {
  districts: DistrictMapData[];
  selectedDistrict: string | null;
  onDistrictSelect: (cortarNo: string) => void;
}

// 가격에 따라 색상 반환 (낮음=초록, 높음=빨강)
function getPriceColor(price: number, minPrice: number, maxPrice: number): string {
  if (price <= 0) return "#94a3b8"; // 데이터 없음: 회색

  const range = maxPrice - minPrice;
  if (range === 0) return "#3b82f6";

  const ratio = (price - minPrice) / range;

  // 파란색(저가) → 주황색(중간) → 빨간색(고가)
  if (ratio < 0.5) {
    const r = Math.round(59 + (251 - 59) * (ratio * 2));
    const g = Math.round(130 + (146 - 130) * (ratio * 2));
    const b = Math.round(246 + (0 - 246) * (ratio * 2));
    return `rgb(${r},${g},${b})`;
  } else {
    const r = Math.round(251 + (239 - 251) * ((ratio - 0.5) * 2));
    const g = Math.round(146 + (68 - 146) * ((ratio - 0.5) * 2));
    const b = Math.round(0);
    return `rgb(${r},${g},${b})`;
  }
}

export default function SeoulMap({
  districts,
  selectedDistrict,
  onDistrictSelect,
}: SeoulMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapInstanceRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<any[]>([]);

  // 가격 범위 계산
  const prices = districts
    .filter((d) => d.avgPrice > 0)
    .map((d) => d.avgPrice);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

  useEffect(() => {
    // Leaflet은 SSR 미지원이므로 동적 임포트
    if (typeof window === "undefined" || !mapRef.current) return;

    import("leaflet").then((L) => {
      // Leaflet 기본 아이콘 경로 수정 (Next.js에서 필요)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "/leaflet/marker-icon-2x.png",
        iconUrl: "/leaflet/marker-icon.png",
        shadowUrl: "/leaflet/marker-shadow.png",
      });

      if (mapInstanceRef.current) return; // 이미 초기화됨

      // 서울 중심 좌표로 지도 초기화
      const map = L.map(mapRef.current!, {
        center: [37.5665, 126.978],
        zoom: 11,
        zoomControl: true,
      });

      // OpenStreetMap 타일 레이어 추가 (오픈소스, 무료)
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      mapInstanceRef.current = map;
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 마커 업데이트
  useEffect(() => {
    if (!mapInstanceRef.current || typeof window === "undefined") return;

    import("leaflet").then((L) => {
      // 기존 마커 제거
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      // 각 구별 원형 마커 추가
      districts.forEach((d) => {
        const color = getPriceColor(d.avgPrice, minPrice, maxPrice);
        const isSelected = d.district.cortarNo === selectedDistrict;

        // 원형 마커 (CircleMarker)로 구별 위치 표시
        const marker = L.circleMarker([d.district.lat, d.district.lng], {
          radius: isSelected ? 28 : 22,
          fillColor: color,
          color: isSelected ? "#1e293b" : "#fff",
          weight: isSelected ? 3 : 1.5,
          opacity: 1,
          fillOpacity: isSelected ? 0.95 : 0.8,
        }).addTo(mapInstanceRef.current);

        // 마커에 구 이름 라벨
        const label = L.divIcon({
          html: `<div style="
            font-size: 11px;
            font-weight: 600;
            color: #1e293b;
            text-shadow: 1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff;
            white-space: nowrap;
            pointer-events: none;
          ">${d.district.name}</div>`,
          className: "",
          iconAnchor: [20, -8],
        });

        L.marker([d.district.lat, d.district.lng], { icon: label }).addTo(
          mapInstanceRef.current
        );

        // 가격 정보 툴팁
        const priceText =
          d.isLoading
            ? "로딩 중..."
            : d.avgPrice > 0
            ? `평균 ${formatKoreanPrice(d.avgPrice)}`
            : "데이터 없음";

        marker.bindTooltip(
          `<div style="font-size:13px;font-weight:600;">${d.district.name}</div>
           <div style="font-size:12px;color:#64748b;">${priceText}</div>
           <div style="font-size:11px;color:#94a3b8;">단지 ${d.complexCount}개</div>`,
          { direction: "top", offset: [0, -10] }
        );

        marker.on("click", () => {
          onDistrictSelect(d.district.cortarNo);
        });

        markersRef.current.push(marker);
      });
    });
  }, [districts, selectedDistrict, minPrice, maxPrice, onDistrictSelect]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full rounded-lg" />

      {/* 범례 */}
      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur rounded-lg p-3 shadow-md z-1000 text-xs">
        <p className="font-semibold text-slate-700 mb-2">매매가 범례</p>
        <div className="flex items-center gap-1">
          <div className="w-4 h-4 rounded-full bg-blue-500" />
          <span className="text-slate-600">저가</span>
          <div className="w-16 h-2 mx-1 rounded" style={{
            background: "linear-gradient(to right, rgb(59,130,246), rgb(251,146,0), rgb(239,68,0))"
          }} />
          <div className="w-4 h-4 rounded-full bg-red-500" />
          <span className="text-slate-600">고가</span>
        </div>
        <div className="flex items-center gap-1 mt-1">
          <div className="w-4 h-4 rounded-full bg-slate-400" />
          <span className="text-slate-500">데이터 없음</span>
        </div>
      </div>
    </div>
  );
}
