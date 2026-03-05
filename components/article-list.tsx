"use client";

import { ApartmentArticle } from "@/types/naver";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Home, ArrowUp, ArrowDown, Minus } from "lucide-react";
import { sqmToPyeong } from "@/lib/seoul-districts";

interface ArticleListProps {
  articles: ApartmentArticle[];
  isLoading: boolean;
  complexName?: string;
}

// 가격 변동 상태 아이콘
function PriceChangeIcon({ state }: { state: string }) {
  if (state === "RISE")
    return <ArrowUp className="w-3 h-3 text-red-500 inline" />;
  if (state === "FALL")
    return <ArrowDown className="w-3 h-3 text-blue-500 inline" />;
  return <Minus className="w-3 h-3 text-slate-400 inline" />;
}

export default function ArticleList({
  articles,
  isLoading,
  complexName,
}: ArticleListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="p-3 border rounded-lg">
            <Skeleton className="h-4 w-32 mb-2" />
            <Skeleton className="h-3 w-full mb-1" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-400">
        <Home className="w-10 h-10 mb-3 opacity-50" />
        <p className="text-sm font-medium">
          {complexName ? `${complexName}의 ` : ""}매매 매물이 없습니다
        </p>
        <p className="text-xs mt-1">다른 단지를 선택해보세요</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {articles.map((article) => (
        <div
          key={article.articleNo}
          className="p-3 border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50/30 transition-colors"
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            {/* 가격 정보 */}
            <div>
              <span className="text-sm font-bold text-slate-800">
                {article.dealOrWarrantPrc}
              </span>
              <PriceChangeIcon state={article.priceChangeState} />
            </div>
            <Badge
              variant="outline"
              className="text-xs shrink-0 text-slate-600"
            >
              {article.tradeTypeName}
            </Badge>
          </div>

          {/* 면적/층 정보 */}
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span>
              {article.area1
                ? `전용 ${article.area1}㎡ (${sqmToPyeong(article.area1)}평)`
                : article.areaName}
            </span>
            <span className="text-slate-300">|</span>
            <span>{article.floorInfo}</span>
          </div>

          {/* 매물 특징 */}
          {article.articleFeatureDesc && (
            <p className="text-xs text-slate-500 line-clamp-1 mb-1.5">
              {article.articleFeatureDesc}
            </p>
          )}

          {/* 태그 목록 */}
          {article.tagList && article.tagList.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {article.tagList.slice(0, 4).map((tag, i) => (
                <span
                  key={i}
                  className="inline-block px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[10px] rounded"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* 중개사무소 */}
          {article.cpName && (
            <p className="text-[10px] text-slate-400 mt-1.5 text-right">
              {article.cpName}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
