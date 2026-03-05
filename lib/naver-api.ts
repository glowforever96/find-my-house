import {
  ApartmentComplex,
  ApartmentArticle,
  NaverComplexListResponse,
  NaverArticleListResponse,
} from "@/types/naver";

/** 구 코드로 아파트 단지 목록 조회 */
export async function fetchComplexesByDistrict(
  cortarNo: string,
  page = 1
): Promise<{ complexList: ApartmentComplex[]; isMoreData: boolean }> {
  const response = await fetch(
    `/api/naver/complexes?cortarNo=${cortarNo}&page=${page}`
  );

  if (!response.ok) {
    throw new Error("단지 목록을 불러오지 못했습니다");
  }

  const data: NaverComplexListResponse = await response.json();
  return {
    complexList: data.complexList || [],
    isMoreData: data.isMoreData || false,
  };
}

/** 단지 번호로 매매 매물 목록 조회 */
export async function fetchArticlesByComplex(
  complexNo: string,
  page = 1
): Promise<{ articleList: ApartmentArticle[]; totalCount: number }> {
  const response = await fetch(
    `/api/naver/articles?complexNo=${complexNo}&page=${page}`
  );

  if (!response.ok) {
    throw new Error("매물 목록을 불러오지 못했습니다");
  }

  const data: NaverArticleListResponse = await response.json();
  return {
    articleList: data.articleList || [],
    totalCount: data.totalCount || 0,
  };
}

/** 가격 문자열을 만원 단위 숫자로 변환 (예: "15억 5,000" → 155000) */
export function parsePriceToManwon(priceStr: string): number {
  if (!priceStr || priceStr === "-") return 0;

  // 쉼표 제거
  const cleaned = priceStr.replace(/,/g, "");

  // 억 단위 파싱
  const eokMatch = cleaned.match(/(\d+)억\s*(\d*)/);
  if (eokMatch) {
    const eok = parseInt(eokMatch[1]) * 10000;
    const man = eokMatch[2] ? parseInt(eokMatch[2]) : 0;
    return eok + man;
  }

  // 만원 단위 파싱
  const manMatch = cleaned.match(/(\d+)/);
  if (manMatch) {
    return parseInt(manMatch[1]);
  }

  return 0;
}
