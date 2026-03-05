import { NextRequest, NextResponse } from "next/server";
import { SEOUL_DISTRICTS } from "@/lib/seoul-districts";
import { fetchDistrictTrades } from "@/lib/molit-api";
import { ApartmentComplex } from "@/types/naver";

// Vercel 서버리스 함수 최대 실행 시간 (초) - Pro 플랜: 최대 300초, Hobby: 최대 10초
export const maxDuration = 30;

// 국토교통부 실거래가 기반 단지 목록 조회
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const cortarNo = searchParams.get("cortarNo");

  if (!cortarNo) {
    return NextResponse.json(
      { error: "cortarNo 파라미터가 필요합니다" },
      { status: 400 }
    );
  }

  const district = SEOUL_DISTRICTS.find((d) => d.cortarNo === cortarNo);
  if (!district) {
    return NextResponse.json(
      { error: "유효하지 않은 cortarNo입니다" },
      { status: 400 }
    );
  }

  try {
    const summary = await fetchDistrictTrades(cortarNo, district.name);

    const complexList: ApartmentComplex[] = summary.topComplexes.map((c) => ({
      complexNo: `${cortarNo}_${c.complexName}`,
      complexName: c.complexName,
      cortarAddress: `${district.name} ${c.dong}`,
      totalHouseholdCount: 0,
      totalDongCount: 0,
      highFloor: 0,
      lowFloor: 0,
      useApproveYmd: c.buildYear,
      minArea: c.avgArea,
      maxArea: c.avgArea,
      dealCount: c.tradeCount,
      leaseCount: 0,
      minDealPrice: c.minPrice,
      maxDealPrice: c.maxPrice,
      dealPriceMin: c.minPrice > 0 ? String(c.minPrice) : undefined,
      dealPriceMax: c.maxPrice > 0 ? String(c.maxPrice) : undefined,
    }));

    return NextResponse.json(
      {
        complexList,
        isMoreData: false,
        meta: {
          avgPrice: summary.avgPrice,
          minPrice: summary.minPrice,
          maxPrice: summary.maxPrice,
          totalTradeCount: summary.totalTradeCount,
          basePeriod: summary.basePeriod,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        },
      }
    );
  } catch (error) {
    console.error(`[${district.name}] 단지 목록 조회 실패:`, error);
    return NextResponse.json(
      { error: "데이터를 불러오는 중 오류가 발생했습니다", complexList: [] },
      { status: 500 }
    );
  }
}
