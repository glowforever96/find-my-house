"use client";

import { SeoulDistrict } from "@/types/naver";
import { formatKoreanPrice } from "@/lib/seoul-districts";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Building2, Home, MapPin } from "lucide-react";

interface DistrictSummaryProps {
  district: SeoulDistrict;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  complexCount: number;
  articleCount: number;
  isLoading: boolean;
}

export default function DistrictSummary({
  district,
  avgPrice,
  minPrice,
  maxPrice,
  complexCount,
  articleCount,
  isLoading,
}: DistrictSummaryProps) {
  return (
    <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl p-4 text-white">
      {/* 구 이름 */}
      <div className="flex items-center gap-2 mb-3">
        <MapPin className="w-4 h-4 text-blue-200" />
        <h2 className="text-lg font-bold">{district.name}</h2>
        <span className="text-sm text-blue-200">아파트 매매가 시세</span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 bg-blue-500" />
          <Skeleton className="h-4 w-64 bg-blue-500" />
        </div>
      ) : avgPrice > 0 ? (
        <>
          {/* 평균 매매가 */}
          <div className="mb-3">
            <p className="text-xs text-blue-200 mb-0.5">평균 매매가</p>
            <p className="text-2xl font-extrabold tracking-tight">
              {formatKoreanPrice(avgPrice)}
              <span className="text-sm font-normal text-blue-200 ml-1">원</span>
            </p>
          </div>

          {/* 최저/최고가 */}
          <div className="flex gap-4 mb-3">
            <div>
              <p className="text-xs text-blue-200">최저</p>
              <p className="text-sm font-semibold">
                {formatKoreanPrice(minPrice)}
              </p>
            </div>
            <div className="w-px bg-blue-500" />
            <div>
              <p className="text-xs text-blue-200">최고</p>
              <p className="text-sm font-semibold">
                {formatKoreanPrice(maxPrice)}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-blue-200 mb-3">
          매매가 데이터를 불러오는 중...
        </p>
      )}

      {/* 통계 */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-blue-500">
        <div className="flex flex-col items-center">
          <Building2 className="w-4 h-4 text-blue-200 mb-1" />
          <span className="text-lg font-bold">{complexCount}</span>
          <span className="text-xs text-blue-200">단지</span>
        </div>
        <div className="flex flex-col items-center">
          <Home className="w-4 h-4 text-blue-200 mb-1" />
          <span className="text-lg font-bold">{articleCount}</span>
          <span className="text-xs text-blue-200">매물</span>
        </div>
        <div className="flex flex-col items-center">
          <TrendingUp className="w-4 h-4 text-blue-200 mb-1" />
          <span className="text-lg font-bold">매매</span>
          <span className="text-xs text-blue-200">거래유형</span>
        </div>
      </div>
    </div>
  );
}
