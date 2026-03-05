import { NextRequest, NextResponse } from "next/server";
import { SEOUL_DISTRICTS } from "@/lib/seoul-districts";
import { fetchDistrictTrades } from "@/lib/molit-api";
import { ApartmentArticle } from "@/types/naver";
import { AptComplexSummary } from "@/types/molit";

// Vercel 서버리스 함수 최대 실행 시간 (초)
export const maxDuration = 30;
import { formatKoreanPrice, sqmToPyeong } from "@/lib/seoul-districts";

// 국토교통부 실거래가 기반 거래 내역 조회
// complexNo 형식: "{cortarNo}_{아파트명}"
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const complexNo = searchParams.get("complexNo");

  if (!complexNo) {
    return NextResponse.json(
      { error: "complexNo 파라미터가 필요합니다" },
      { status: 400 }
    );
  }

  const underscoreIdx = complexNo.indexOf("_");
  if (underscoreIdx === -1) {
    return NextResponse.json({ articleList: [], totalCount: 0 });
  }

  const cortarNo = complexNo.substring(0, underscoreIdx);
  const complexName = complexNo.substring(underscoreIdx + 1);

  const district = SEOUL_DISTRICTS.find((d) => d.cortarNo === cortarNo);
  if (!district) {
    return NextResponse.json({ articleList: [], totalCount: 0 });
  }

  const districtLat = district.lat;
  const districtLng = district.lng;
  const districtName = district.name;

  /** 단지 실거래 내역을 ApartmentArticle 목록으로 변환 */
  function complexToArticles(complex: AptComplexSummary): ApartmentArticle[] {
    if (complex.tradeItems && complex.tradeItems.length > 0) {
      return complex.tradeItems.map((item, idx) => {
        const price = parseInt(item.dealAmount.replace(/,/g, "")) || 0;
        const area = parseFloat(item.excluUseAr) || 0;
        return {
          articleNo: `${complexNo}_${idx}`,
          articleName: item.aptNm,
          tradeTypeName: "매매",
          dealOrWarrantPrc: formatKoreanPrice(price),
          areaName: area > 0 ? `${sqmToPyeong(area)}평` : item.excluUseAr,
          area1: area,
          area2: 0,
          floorInfo: `${item.floor}층`,
          priceChangeState: "KEEP",
          recentlyUpdated: 1,
          articleFeatureDesc: `${item.dealYear}년 ${item.dealMonth.trim()}월 ${item.dealDay.trim()}일 실거래 | ${item.umdNm} | ${item.buildYear}년 건축`,
          tagList: [
            item.buildYear ? `${item.buildYear}년 건축` : "",
            item.floor ? `${item.floor.trim()}층` : "",
            item.dealingGbn?.trim() || "중개거래",
          ].filter(Boolean),
          buildingName: item.aptNm,
          cpName: "국토교통부 실거래가",
          cpPcArticleUrl: "https://rtms.molit.go.kr",
          latitude: districtLat,
          longitude: districtLng,
        };
      });
    }

    // 실거래 원본 없을 때 요약 정보로 대체
    const prices = [
      complex.recentPrice,
      complex.avgPrice,
      complex.minPrice,
      complex.maxPrice,
    ].filter((p) => p > 0);

    return prices.map((price, idx) => ({
      articleNo: `${complexNo}_${idx}`,
      articleName: complex.complexName,
      tradeTypeName: "매매",
      dealOrWarrantPrc: formatKoreanPrice(price),
      areaName: `${sqmToPyeong(complex.avgArea)}평`,
      area1: complex.avgArea,
      area2: 0,
      floorInfo:
        idx === 0 ? "최근 거래" : idx === 1 ? "평균" : idx === 2 ? "최저" : "최고",
      priceChangeState: "KEEP",
      recentlyUpdated: 1,
      articleFeatureDesc: `${complex.recentTradeDate} 실거래 | ${complex.dong} | ${complex.buildYear}년 건축`,
      tagList: [
        `${complex.buildYear}년 건축`,
        `전용 ${complex.avgArea}㎡`,
        "실거래가",
      ],
      buildingName: complex.complexName,
      cpName: "국토교통부 실거래가",
      cpPcArticleUrl: "https://rtms.molit.go.kr",
      latitude: districtLat,
      longitude: districtLng,
    }));
  }

  try {
    const summary = await fetchDistrictTrades(cortarNo, districtName);

    const targetComplex = summary.topComplexes.find(
      (c) => c.complexName === complexName
    );

    if (!targetComplex) {
      return NextResponse.json({ articleList: [], totalCount: 0 });
    }

    const articleList = complexToArticles(targetComplex);

    return NextResponse.json(
      { articleList, totalCount: targetComplex.tradeCount },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        },
      }
    );
  } catch (error) {
    console.error("실거래 목록 조회 실패:", error);
    return NextResponse.json(
      { articleList: [], totalCount: 0 },
      { status: 500 }
    );
  }
}
