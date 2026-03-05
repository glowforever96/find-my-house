"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { SEOUL_DISTRICTS, formatKoreanPrice } from "@/lib/seoul-districts";
import { fetchComplexesByDistrict, fetchArticlesByComplex } from "@/lib/naver-api";
import { ApartmentComplex, ApartmentArticle } from "@/types/naver";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import ComplexCard from "@/components/complex-card";
import ArticleList from "@/components/article-list";
import DistrictSummary from "@/components/district-summary";
import { MapPin, Search, RefreshCw, Building2, ChevronRight, ExternalLink } from "lucide-react";

// react-leaflet은 SSR 미지원이므로 dynamic import
const SeoulMap = dynamic(() => import("@/components/seoul-map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-lg">
      <div className="text-center text-slate-400">
        <MapPin className="w-10 h-10 mx-auto mb-2 animate-pulse" />
        <p className="text-sm">지도 로딩 중...</p>
      </div>
    </div>
  ),
});

// 구별 캐시 타입
interface DistrictCache {
  complexList: ApartmentComplex[];
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  loadedAt: number;
}

// 캐시 유효 시간 (5분)
const CACHE_TTL = 5 * 60 * 1000;

export default function Home() {
  // 선택된 구
  const [selectedCortarNo, setSelectedCortarNo] = useState<string>(
    SEOUL_DISTRICTS[0].cortarNo // 강남구 기본 선택
  );

  // 구별 데이터 캐시
  const districtCacheRef = useRef<Map<string, DistrictCache>>(new Map());

  // 현재 선택 구의 단지 목록
  const [complexList, setComplexList] = useState<ApartmentComplex[]>([]);
  const [isComplexLoading, setIsComplexLoading] = useState(false);
  const [complexError, setComplexError] = useState<string | null>(null);

  // 무한스크롤: 현재 화면에 렌더링할 단지 수
  const [displayCount, setDisplayCount] = useState(20);
  // 무한스크롤 감지용 sentinel 요소
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 선택된 단지
  const [selectedComplexNo, setSelectedComplexNo] = useState<string | null>(null);

  // 매물 목록
  const [articles, setArticles] = useState<ApartmentArticle[]>([]);
  const [isArticleLoading, setIsArticleLoading] = useState(false);

  // 지도용 구별 평균가 데이터
  const [mapDistrictData, setMapDistrictData] = useState<
    Array<{
      district: typeof SEOUL_DISTRICTS[0];
      avgPrice: number;
      complexCount: number;
      isLoading: boolean;
    }>
  >(
    SEOUL_DISTRICTS.map((d) => ({
      district: d,
      avgPrice: 0,
      complexCount: 0,
      isLoading: false,
    }))
  );

  // 현재 선택된 구 정보
  const currentDistrict = SEOUL_DISTRICTS.find(
    (d) => d.cortarNo === selectedCortarNo
  )!;

  // 구별 단지 데이터 로드
  const loadDistrictData = useCallback(async (cortarNo: string) => {
    // 캐시 확인
    const cached = districtCacheRef.current.get(cortarNo);
    if (cached && Date.now() - cached.loadedAt < CACHE_TTL) {
      setComplexList(cached.complexList);
      setSelectedComplexNo(null);
      setArticles([]);
      return cached;
    }

    setIsComplexLoading(true);
    setComplexError(null);
    setComplexList([]);
    setSelectedComplexNo(null);
    setArticles([]);

    try {
      const { complexList: fetched } = await fetchComplexesByDistrict(cortarNo);

      // 매매가 통계 계산
      const prices = fetched
        .filter((c) => c.minDealPrice > 0)
        .flatMap((c) => [c.minDealPrice, c.maxDealPrice])
        .filter((p) => p > 0);

      const avgPrice =
        prices.length > 0
          ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
          : 0;
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

      const cacheEntry: DistrictCache = {
        complexList: fetched,
        avgPrice,
        minPrice,
        maxPrice,
        loadedAt: Date.now(),
      };

      districtCacheRef.current.set(cortarNo, cacheEntry);
      setComplexList(fetched);

      // 지도 데이터 업데이트
      setMapDistrictData((prev) =>
        prev.map((item) =>
          item.district.cortarNo === cortarNo
            ? {
                ...item,
                avgPrice,
                complexCount: fetched.length,
                isLoading: false,
              }
            : item
        )
      );

      return cacheEntry;
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "데이터 로드 실패";
      setComplexError(errorMsg);
      return null;
    } finally {
      setIsComplexLoading(false);
    }
  }, []);

  // 단지 선택 시 매물 로드
  const loadArticles = useCallback(async (complexNo: string) => {
    setIsArticleLoading(true);
    setArticles([]);

    try {
      const { articleList } = await fetchArticlesByComplex(complexNo);
      setArticles(articleList);
    } catch {
      setArticles([]);
    } finally {
      setIsArticleLoading(false);
    }
  }, []);

  // 초기 로드 및 구 변경 시
  useEffect(() => {
    loadDistrictData(selectedCortarNo);
    // 구 변경 시 표시 개수 초기화
    setDisplayCount(20);
  }, [selectedCortarNo, loadDistrictData]);

  // Intersection Observer: sentinel이 보이면 표시 개수 20개 추가
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setDisplayCount((prev) => prev + 20);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [complexList.length, displayCount]);

  // 단지 선택 시 매물 로드
  useEffect(() => {
    if (selectedComplexNo) {
      loadArticles(selectedComplexNo);
    }
  }, [selectedComplexNo, loadArticles]);

  // 현재 구의 통계
  const currentCache = districtCacheRef.current.get(selectedCortarNo);
  const avgPrice = currentCache?.avgPrice ?? 0;
  const minPrice = currentCache?.minPrice ?? 0;
  const maxPrice = currentCache?.maxPrice ?? 0;

  // 선택된 단지 정보
  const selectedComplex = complexList.find(
    (c) => c.complexNo === selectedComplexNo
  );

  // 구 선택 핸들러
  const handleDistrictSelect = useCallback(
    (cortarNo: string) => {
      setSelectedCortarNo(cortarNo);
    },
    []
  );

  // 배경 가격 로드 (지도용 - 백그라운드에서 주요 구 데이터 로드)
  useEffect(() => {
    const loadTopDistricts = async () => {
      // 강남, 서초, 송파, 마포, 용산만 미리 로드
      const topDistricts = ["1168000000", "1165000000", "1171000000", "1144000000", "1117000000"];

      for (const cortarNo of topDistricts) {
        if (cortarNo === selectedCortarNo) continue; // 이미 로드됨
        if (districtCacheRef.current.has(cortarNo)) continue; // 이미 캐시됨

        setMapDistrictData((prev) =>
          prev.map((item) =>
            item.district.cortarNo === cortarNo
              ? { ...item, isLoading: true }
              : item
          )
        );

        try {
          const { complexList: fetched } = await fetchComplexesByDistrict(cortarNo);
          const prices = fetched
            .filter((c) => c.minDealPrice > 0)
            .flatMap((c) => [c.minDealPrice, c.maxDealPrice])
            .filter((p) => p > 0);

          const avg =
            prices.length > 0
              ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
              : 0;

          districtCacheRef.current.set(cortarNo, {
            complexList: fetched,
            avgPrice: avg,
            minPrice: prices.length > 0 ? Math.min(...prices) : 0,
            maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
            loadedAt: Date.now(),
          });

          setMapDistrictData((prev) =>
            prev.map((item) =>
              item.district.cortarNo === cortarNo
                ? { ...item, avgPrice: avg, complexCount: fetched.length, isLoading: false }
                : item
            )
          );
        } catch {
          setMapDistrictData((prev) =>
            prev.map((item) =>
              item.district.cortarNo === cortarNo
                ? { ...item, isLoading: false }
                : item
            )
          );
        }

        // API 요청 간 딜레이 (rate limit 방지)
        await new Promise((r) => setTimeout(r, 500));
      }
    };

    loadTopDistricts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h1 className="font-bold text-slate-800 text-lg">
              서울 아파트 시세
            </h1>
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
              국토교통부 실거래가
            </Badge>
          </div>

          {/* 구 선택 드롭다운 */}
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 hidden sm:block" />
            <Select
              value={selectedCortarNo}
              onValueChange={handleDistrictSelect}
            >
              <SelectTrigger className="w-32 sm:w-40 h-9 text-sm">
                <SelectValue placeholder="구 선택" />
              </SelectTrigger>
              <SelectContent>
                {SEOUL_DISTRICTS.map((d) => (
                  <SelectItem key={d.cortarNo} value={d.cortarNo}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <button
              onClick={() => {
                districtCacheRef.current.delete(selectedCortarNo);
                loadDistrictData(selectedCortarNo);
              }}
              className="p-2 hover:bg-slate-100 rounded-md transition-colors"
              title="새로고침"
            >
              <RefreshCw className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-screen-2xl mx-auto px-4 py-4">
        {/*
          모바일: 1열, order로 순서 제어 (구요약 → 지도 → 단지탭 → 구현황)
          데스크탑: 2열 그리드, col-2가 row-span-2로 지도+구현황 차지
        */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr] lg:grid-rows-[auto_1fr] lg:h-[calc(100vh-5rem)]">

          {/* [모바일 order-1 / 데스크탑 col-1 row-1] 구 요약 카드 */}
          <div className="order-1 lg:order-none lg:col-start-1 lg:row-start-1">
            <DistrictSummary
              district={currentDistrict}
              avgPrice={avgPrice}
              minPrice={minPrice}
              maxPrice={maxPrice}
              complexCount={complexList.length}
              articleCount={complexList.reduce(
                (sum, c) => sum + (c.dealCount || 0),
                0
              )}
              isLoading={isComplexLoading}
            />
          </div>

          {/* [모바일 order-3 / 데스크탑 col-1 row-2] 단지 목록 / 매물 목록 탭 */}
          <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2 flex flex-col lg:overflow-hidden lg:min-h-0">
            <Tabs defaultValue="complexes" className="flex-1 flex flex-col lg:min-h-0">
              <TabsList className="grid grid-cols-2 shrink-0">
                <TabsTrigger value="complexes" className="text-sm">
                  단지 목록
                  {complexList.length > 0 && (
                    <Badge variant="secondary" className="ml-1.5 text-xs">
                      {complexList.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="articles" className="text-sm">
                  매물 목록
                  {articles.length > 0 && (
                    <Badge variant="secondary" className="ml-1.5 text-xs">
                      {articles.length}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* 단지 목록 탭 */}
              <TabsContent
                value="complexes"
                className="lg:flex-1 overflow-y-auto mt-2 lg:min-h-0 max-h-[60vh] lg:max-h-none"
              >
                {isComplexLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="p-3 border rounded-xl">
                        <Skeleton className="h-4 w-40 mb-2" />
                        <Skeleton className="h-3 w-full mb-2" />
                        <Skeleton className="h-8 w-full mb-2" />
                        <div className="grid grid-cols-2 gap-2">
                          <Skeleton className="h-3 w-20" />
                          <Skeleton className="h-3 w-20" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : complexError ? (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <Building2 className="w-10 h-10 mb-3 opacity-50" />
                    <p className="text-sm text-center">{complexError}</p>
                    <button
                      onClick={() => loadDistrictData(selectedCortarNo)}
                      className="mt-3 text-xs text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      다시 시도
                    </button>
                  </div>
                ) : complexList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <Building2 className="w-10 h-10 mb-3 opacity-50" />
                    <p className="text-sm">단지 정보가 없습니다</p>
                  </div>
                ) : (
                  <div className="space-y-2 pb-4">
                    {complexList.slice(0, displayCount).map((complex) => (
                      <ComplexCard
                        key={complex.complexNo}
                        complex={complex}
                        isSelected={selectedComplexNo === complex.complexNo}
                        onClick={() => {
                          setSelectedComplexNo(
                            selectedComplexNo === complex.complexNo
                              ? null
                              : complex.complexNo
                          );
                        }}
                      />
                    ))}
                    {/* 무한스크롤 sentinel: 더 불러올 데이터가 있을 때만 표시 */}
                    {displayCount < complexList.length && (
                      <div
                        ref={sentinelRef}
                        className="flex items-center justify-center py-4 text-slate-400"
                      >
                        <div className="flex items-center gap-2 text-xs">
                          <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                          {displayCount} / {complexList.length}개 단지
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* 매물 목록 탭 */}
              <TabsContent
                value="articles"
                className="lg:flex-1 overflow-y-auto mt-2 lg:min-h-0 max-h-[60vh] lg:max-h-none"
              >
                {selectedComplex ? (
                  <>
                    <div className="flex items-center gap-2 mb-3 p-2 bg-blue-50 rounded-lg">
                      <ChevronRight className="w-4 h-4 text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-700 truncate">
                          {selectedComplex.complexName}
                        </p>
                        <p className="text-xs text-blue-500 truncate">
                          {selectedComplex.cortarAddress}
                        </p>
                      </div>
                      <a
                        href={`https://rtms.molit.go.kr`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto shrink-0"
                        title="국토교통부 실거래가 공개시스템"
                      >
                        <ExternalLink className="w-4 h-4 text-blue-400 hover:text-blue-600" />
                      </a>
                    </div>
                    <Separator className="mb-3" />
                    <ArticleList
                      articles={articles}
                      isLoading={isArticleLoading}
                      complexName={selectedComplex.complexName}
                    />
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <Building2 className="w-10 h-10 mb-3 opacity-50" />
                    <p className="text-sm font-medium">단지를 선택하세요</p>
                    <p className="text-xs mt-1 text-center">
                      단지 목록에서 단지를 선택하면
                      <br />
                      매물 정보를 볼 수 있습니다
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* [모바일 order-2 / 데스크탑 col-2 row-span-2] 지도 + 구별 시세 테이블 */}
          <div className="order-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-2 flex flex-col gap-3 lg:min-h-0">
            {/* 지도 영역 */}
            <div className="h-64 lg:flex-1 lg:min-h-0 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
              <SeoulMap
                districts={mapDistrictData}
                selectedDistrict={selectedCortarNo}
                onDistrictSelect={handleDistrictSelect}
              />
            </div>

            {/* 구별 시세 테이블 */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-700">
                  서울 25개 구 아파트 매매가 현황
                </h3>
              </div>
              <div className="overflow-x-auto">
                <div className="flex gap-2 p-3 min-w-max">
                  {SEOUL_DISTRICTS.map((district) => {
                    const cache = districtCacheRef.current.get(district.cortarNo);
                    const isSelected = district.cortarNo === selectedCortarNo;
                    const mapData = mapDistrictData.find(
                      (d) => d.district.cortarNo === district.cortarNo
                    );

                    return (
                      <button
                        key={district.cortarNo}
                        onClick={() => handleDistrictSelect(district.cortarNo)}
                        className={`flex flex-col items-center p-2.5 rounded-lg border transition-all min-w-[80px] ${
                          isSelected
                            ? "border-blue-500 bg-blue-50 shadow-sm"
                            : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`text-xs font-semibold mb-1 ${
                            isSelected ? "text-blue-700" : "text-slate-700"
                          }`}
                        >
                          {district.name}
                        </span>
                        {mapData?.isLoading ? (
                          <Skeleton className="h-3 w-14" />
                        ) : cache?.avgPrice && cache.avgPrice > 0 ? (
                          <span
                            className={`text-xs ${
                              isSelected ? "text-blue-600" : "text-slate-500"
                            }`}
                          >
                            {formatKoreanPrice(cache.avgPrice)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
