"use client";

import { ApartmentComplex } from "@/types/naver";
import { formatKoreanPrice, sqmToPyeong } from "@/lib/seoul-districts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Home, Calendar, TrendingUp } from "lucide-react";

interface ComplexCardProps {
  complex: ApartmentComplex;
  onClick?: () => void;
  isSelected?: boolean;
}

export default function ComplexCard({
  complex,
  onClick,
  isSelected,
}: ComplexCardProps) {
  // 사용승인일에서 연도 추출
  const buildYear = complex.useApproveYmd
    ? complex.useApproveYmd.substring(0, 4)
    : "-";

  // 단지 연식 계산
  const currentYear = new Date().getFullYear();
  const buildAge = buildYear !== "-" ? currentYear - parseInt(buildYear) : null;

  // 면적 표시 (최소~최대)
  const areaText =
    complex.minArea && complex.maxArea
      ? `${sqmToPyeong(complex.minArea)}~${sqmToPyeong(complex.maxArea)}평`
      : "-";

  return (
    <Card
      className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected
          ? "ring-2 ring-blue-500 shadow-md bg-blue-50/50"
          : "hover:bg-slate-50"
      }`}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-semibold leading-tight line-clamp-2">
            {complex.complexName}
          </CardTitle>
          {complex.dealCount > 0 && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              매물 {complex.dealCount}
            </Badge>
          )}
        </div>
        <p className="text-xs text-slate-500 line-clamp-1">
          {complex.cortarAddress}
        </p>
      </CardHeader>

      <CardContent className="pt-0">
        {/* 매매가 표시 */}
        {(complex.minDealPrice > 0 || complex.maxDealPrice > 0) && (
          <div className="mb-3 p-2 bg-slate-50 rounded-md">
            <div className="flex items-center gap-1 mb-1">
              <TrendingUp className="w-3 h-3 text-blue-600" />
              <span className="text-xs font-medium text-blue-700">매매가</span>
            </div>
            {complex.minDealPrice === complex.maxDealPrice ? (
              <p className="text-sm font-bold text-slate-800">
                {formatKoreanPrice(complex.minDealPrice)}원
              </p>
            ) : (
              <p className="text-sm font-bold text-slate-800">
                {formatKoreanPrice(complex.minDealPrice)} ~{" "}
                {formatKoreanPrice(complex.maxDealPrice)}원
              </p>
            )}
          </div>
        )}

        {/* 단지 정보 그리드 */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Home className="w-3 h-3 text-slate-400" />
            <span>{complex.totalHouseholdCount.toLocaleString()}세대</span>
          </div>

          <div className="flex items-center gap-1.5 text-slate-600">
            <Building2 className="w-3 h-3 text-slate-400" />
            <span>{areaText}</span>
          </div>

          <div className="flex items-center gap-1.5 text-slate-600">
            <Calendar className="w-3 h-3 text-slate-400" />
            <span>
              {buildYear}년
              {buildAge !== null && (
                <span className="text-slate-400 ml-1">({buildAge}년차)</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-slate-600">
            <Building2 className="w-3 h-3 text-slate-400" />
            <span>최고 {complex.highFloor}층</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
