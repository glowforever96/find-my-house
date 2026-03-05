import { XMLParser } from "fast-xml-parser";
import {
  AptTradeItem,
  AptComplexSummary,
  DistrictTradeSummary,
} from "@/types/molit";

const MOLIT_ENDPOINT =
  "https://apis.data.go.kr/1613000/RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev";

// 서울 25개 구 법정동 코드 (앞 5자리)
export const DISTRICT_LAWD_CODES: Record<string, string> = {
  "1111000000": "11110", // 종로구
  "1114000000": "11140", // 중구
  "1117000000": "11170", // 용산구
  "1120000000": "11200", // 성동구
  "1121500000": "11215", // 광진구
  "1123000000": "11230", // 동대문구
  "1126000000": "11260", // 중랑구
  "1129000000": "11290", // 성북구
  "1130500000": "11305", // 강북구
  "1132000000": "11320", // 도봉구
  "1135000000": "11350", // 노원구
  "1138000000": "11380", // 은평구
  "1141000000": "11410", // 서대문구
  "1144000000": "11440", // 마포구
  "1147000000": "11470", // 양천구
  "1150000000": "11500", // 강서구
  "1153000000": "11530", // 구로구
  "1154500000": "11545", // 금천구
  "1156000000": "11560", // 영등포구
  "1159000000": "11590", // 동작구
  "1162000000": "11620", // 관악구
  "1165000000": "11650", // 서초구
  "1168000000": "11680", // 강남구
  "1171000000": "11710", // 송파구
  "1174000000": "11740", // 강동구
};

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  parseAttributeValue: true,
  // 숫자처럼 보이는 값도 문자열로 유지 (건축년도 등)
  parseTagValue: false,
});

/** 최근 N개월 YYYYMM 목록 생성 */
function getRecentMonths(count = 3): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    months.push(`${year}${month}`);
  }
  return months;
}

/** 거래금액 문자열을 만원 숫자로 변환 ("85,000" → 85000) */
export function parsePriceStr(priceStr: string): number {
  return parseInt(String(priceStr).replace(/,/g, "").trim()) || 0;
}

/** XML 응답 파싱 → AptTradeItem 배열 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseXmlResponse(xmlText: string): AptTradeItem[] {
  const parsed = xmlParser.parse(xmlText);
  const body = parsed?.response?.body;

  if (!body) return [];

  // resultCode: "000" 또는 "00"이 정상 응답
  const resultCode = String(parsed?.response?.header?.resultCode ?? "");
  if (resultCode && !resultCode.startsWith("00")) {
    const msg = parsed?.response?.header?.resultMsg || "API 오류";
    throw new Error(`API 오류 [${resultCode}]: ${msg}`);
  }

  const items = body?.items?.item;
  if (!items) return [];

  // 단일 item인 경우 배열로 래핑
  const itemArray = Array.isArray(items) ? items : [items];

  return itemArray.map((item) => ({
    sggCd: String(item.sggCd ?? ""),
    umdCd: String(item.umdCd ?? ""),
    umdNm: String(item.umdNm ?? ""),
    aptNm: String(item.aptNm ?? ""),
    aptSeq: String(item.aptSeq ?? ""),
    jibun: String(item.jibun ?? ""),
    bonbun: String(item.bonbun ?? ""),
    bubun: String(item.bubun ?? ""),
    roadNm: String(item.roadNm ?? ""),
    roadNmSggCd: String(item.roadNmSggCd ?? ""),
    roadNmCd: String(item.roadNmCd ?? ""),
    roadNmSeq: String(item.roadNmSeq ?? ""),
    roadNmbCd: String(item.roadNmbCd ?? ""),
    roadNmBonbun: String(item.roadNmBonbun ?? ""),
    roadNmBubun: String(item.roadNmBubun ?? ""),
    excluUseAr: String(item.excluUseAr ?? "0"),
    dealYear: String(item.dealYear ?? ""),
    dealMonth: String(item.dealMonth ?? "").trim(),
    dealDay: String(item.dealDay ?? "").trim(),
    dealAmount: String(item.dealAmount ?? "0"),
    floor: String(item.floor ?? "").trim(),
    buildYear: String(item.buildYear ?? ""),
    aptDong: String(item.aptDong ?? ""),
    cdealType: String(item.cdealType ?? ""),
    cdealDay: String(item.cdealDay ?? ""),
    dealingGbn: String(item.dealingGbn ?? ""),
    estateAgentSggNm: String(item.estateAgentSggNm ?? ""),
    rgstDate: String(item.rgstDate ?? ""),
    slerGbn: String(item.slerGbn ?? ""),
    buyerGbn: String(item.buyerGbn ?? ""),
    landLeaseholdGbn: String(item.landLeaseholdGbn ?? ""),
    landCd: String(item.landCd ?? ""),
  }));
}

/** 국토교통부 API 한 달치 데이터 조회 (XML) */
async function fetchMonthlyTrades(
  lawdCd: string,
  dealYmd: string,
  pageNo = 1,
  numOfRows = 1000
): Promise<AptTradeItem[]> {
  const apiKey = process.env.MOLIT_API_KEY;
  if (!apiKey) throw new Error("MOLIT_API_KEY 환경변수가 설정되지 않았습니다");

  const params = new URLSearchParams({
    serviceKey: apiKey,
    pageNo: String(pageNo),
    numOfRows: String(numOfRows),
    LAWD_CD: lawdCd,
    DEAL_YMD: dealYmd,
  });

  const url = `${MOLIT_ENDPOINT}?${params}`;
  const res = await fetch(url, {
    next: { revalidate: 3600 },
    headers: {
      Accept: "application/xml, text/xml, */*",
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Referer: "https://www.data.go.kr/",
    },
  });

  if (!res.ok) {
    throw new Error(`HTTP 오류: ${res.status} ${res.statusText}`);
  }

  const xmlText = await res.text();

  // Request Blocked 등 HTML 응답 감지
  if (xmlText.includes("<HTML>") || xmlText.includes("<!DOCTYPE")) {
    throw new Error(`게이트웨이 오류: ${xmlText.substring(0, 100)}`);
  }

  return parseXmlResponse(xmlText);
}

/** 구별 최근 3개월 아파트 거래 데이터 조회 */
export async function fetchDistrictTrades(
  cortarNo: string,
  districtName: string
): Promise<DistrictTradeSummary> {
  const lawdCd = DISTRICT_LAWD_CODES[cortarNo];
  if (!lawdCd) throw new Error(`알 수 없는 구 코드: ${cortarNo}`);

  const months = getRecentMonths(3);
  const allItems: AptTradeItem[] = [];

  // 최근 3개월 데이터를 병렬로 조회
  const results = await Promise.allSettled(
    months.map((m) => fetchMonthlyTrades(lawdCd, m))
  );

  for (const result of results) {
    if (result.status === "fulfilled") {
      allItems.push(...result.value);
    } else {
      console.warn("월별 조회 실패:", result.reason);
    }
  }

  // 해제 건 제외 (cdealType이 "Y"이면 해제)
  const validItems = allItems.filter((item) => item.cdealType !== "Y");

  if (validItems.length === 0) {
    return {
      districtName,
      cortarNo,
      lawdCd,
      avgPrice: 0,
      minPrice: 0,
      maxPrice: 0,
      totalTradeCount: 0,
      topComplexes: [],
      basePeriod: `${months[months.length - 1].slice(0, 4)}년 ${parseInt(months[months.length - 1].slice(4))}~${parseInt(months[0].slice(4))}월`,
    };
  }

  // 단지별로 그룹화 (아파트명 기준)
  const complexMap = new Map<string, AptTradeItem[]>();
  for (const item of validItems) {
    const key = item.aptNm;
    if (!complexMap.has(key)) complexMap.set(key, []);
    complexMap.get(key)!.push(item);
  }

  // 단지별 집계
  const complexSummaries: AptComplexSummary[] = [];
  for (const [name, items] of complexMap) {
    const prices = items.map((i) => parsePriceStr(i.dealAmount));
    const areas = items
      .map((i) => parseFloat(i.excluUseAr))
      .filter((a) => !isNaN(a));

    const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avgArea =
      areas.length > 0
        ? Math.round((areas.reduce((a, b) => a + b, 0) / areas.length) * 10) / 10
        : 0;

    // 최근 거래일 순으로 정렬
    const sortedByDate = [...items].sort((a, b) => {
      const da = `${a.dealYear}${a.dealMonth.padStart(2, "0")}${a.dealDay.padStart(2, "0")}`;
      const db = `${b.dealYear}${b.dealMonth.padStart(2, "0")}${b.dealDay.padStart(2, "0")}`;
      return db.localeCompare(da);
    });

    const latest = sortedByDate[0];
    const recentTradeDate = `${latest.dealYear}년 ${latest.dealMonth.trim()}월`;

    complexSummaries.push({
      complexName: name,
      dong: items[0].umdNm,
      buildYear: items[0].buildYear,
      recentPrice: parsePriceStr(sortedByDate[0].dealAmount),
      avgPrice: avg,
      minPrice: min,
      maxPrice: max,
      tradeCount: items.length,
      avgArea,
      recentTradeDate,
      tradeItems: sortedByDate.slice(0, 10), // 최근 10건
    });
  }

  // 거래 건수 많은 순으로 정렬
  complexSummaries.sort((a, b) => b.tradeCount - a.tradeCount);

  // 구 전체 통계
  const allPrices = validItems.map((i) => parsePriceStr(i.dealAmount));
  const districtAvg = Math.round(
    allPrices.reduce((a, b) => a + b, 0) / allPrices.length
  );

  const basePeriod = `${months[months.length - 1].slice(0, 4)}년 ${parseInt(months[months.length - 1].slice(4))}~${parseInt(months[0].slice(4))}월`;

  return {
    districtName,
    cortarNo,
    lawdCd,
    avgPrice: districtAvg,
    minPrice: Math.min(...allPrices),
    maxPrice: Math.max(...allPrices),
    totalTradeCount: validItems.length,
    topComplexes: complexSummaries,
    basePeriod,
  };
}
