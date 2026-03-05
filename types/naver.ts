// 네이버 부동산 API 응답 타입 정의

/** 서울 구(행정구역) 정보 */
export interface SeoulDistrict {
  name: string;       // 구 이름 (예: 강남구)
  cortarNo: string;   // 네이버 부동산 코드
  lat: number;        // 위도
  lng: number;        // 경도
}

/** 아파트 단지 정보 */
export interface ApartmentComplex {
  complexNo: string;          // 단지 번호
  complexName: string;        // 단지명
  cortarAddress: string;      // 주소
  totalHouseholdCount: number; // 총 세대수
  totalDongCount: number;     // 동 수
  highFloor: number;          // 최고층
  lowFloor: number;           // 최저층
  useApproveYmd: string;      // 사용승인일
  minArea: number;            // 최소 면적
  maxArea: number;            // 최대 면적
  dealCount: number;          // 매매 매물 수
  leaseCount: number;         // 전세 매물 수
  minDealPrice: number;       // 최저 매매가 (만원)
  maxDealPrice: number;       // 최고 매매가 (만원)
  dealPriceMin?: string;      // 최저 매매가 표시용
  dealPriceMax?: string;      // 최고 매매가 표시용
  latitude?: number;
  longitude?: number;
}

/** 아파트 매물 정보 */
export interface ApartmentArticle {
  articleNo: string;          // 매물 번호
  articleName: string;        // 매물명
  tradeTypeName: string;      // 거래 유형 (매매/전세/월세)
  dealOrWarrantPrc: string;   // 매매가/전세가
  areaName: string;           // 면적 타입명
  area1: number;              // 전용면적
  area2: number;              // 공급면적
  floorInfo: string;          // 층 정보
  priceChangeState: string;   // 가격 변동
  recentlyUpdated: number;    // 최근 업데이트 여부
  articleFeatureDesc: string; // 매물 특징
  tagList: string[];          // 태그 목록
  buildingName: string;       // 빌딩명
  cpName: string;             // 중개사무소명
  cpPcArticleUrl?: string;    // 매물 URL
  latitude: number;
  longitude: number;
}

/** 네이버 부동산 API - 단지 목록 응답 */
export interface NaverComplexListResponse {
  isMoreData: boolean;
  complexList: ApartmentComplex[];
}

/** 네이버 부동산 API - 매물 목록 응답 */
export interface NaverArticleListResponse {
  isMoreData: boolean;
  articleList: ApartmentArticle[];
  totalCount: number;
}

/** 구별 아파트 시세 요약 */
export interface DistrictPriceSummary {
  district: SeoulDistrict;
  avgDealPrice: number;     // 평균 매매가 (만원)
  minDealPrice: number;     // 최저 매매가 (만원)
  maxDealPrice: number;     // 최고 매매가 (만원)
  totalComplexCount: number; // 총 단지 수
  dealArticleCount: number; // 매매 매물 수
  topComplexes: ApartmentComplex[]; // 주요 단지 목록
  isLoading: boolean;
  error?: string;
}
