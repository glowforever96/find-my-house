// 국토교통부 아파트 매매 실거래가 상세 자료 API 응답 타입
// API: RTMSDataSvcAptTradeDev (https://www.data.go.kr/data/15126468/openapi.do)

/** 아파트 매매 실거래 건별 상세 데이터 */
export interface AptTradeItem {
  sggCd: string;              // 시군구코드
  umdCd: string;              // 읍면동코드
  umdNm: string;              // 법정동명 (예: 대치동)
  aptNm: string;              // 아파트명
  aptSeq: string;             // 단지일련번호
  jibun: string;              // 지번
  bonbun: string;             // 본번
  bubun: string;              // 부번
  roadNm: string;             // 도로명
  roadNmSggCd: string;        // 도로명시군구코드
  roadNmCd: string;           // 도로명코드
  roadNmSeq: string;          // 도로명일련번호코드
  roadNmbCd: string;          // 도로명지하여부코드
  roadNmBonbun: string;       // 도로명건물본번호
  roadNmBubun: string;        // 도로명건물부번호
  excluUseAr: string;         // 전용면적 (㎡, 예: "84.97")
  dealYear: string;           // 계약년도 (예: "2025")
  dealMonth: string;          // 계약월 (예: "1")
  dealDay: string;            // 계약일 (예: "3")
  dealAmount: string;         // 거래금액 (만원, 예: "85,000")
  floor: string;              // 층
  buildYear: string;          // 건축년도 (예: "2005")
  aptDong: string;            // 동 정보 (소유권 이전등기 완료 시 공개)
  cdealType: string;          // 해제여부 (해제 시 "Y")
  cdealDay: string;           // 해제사유발생일
  dealingGbn: string;         // 거래유형 (중개거래/직거래 등)
  estateAgentSggNm: string;   // 중개사소재지
  rgstDate: string;           // 등기일자
  slerGbn: string;            // 매도인 구분
  buyerGbn: string;           // 매수인 구분
  landLeaseholdGbn: string;   // 토지임차권 여부
  landCd: string;             // 지목코드
}

/** API 응답 바디 */
export interface MolitApiBody {
  items: { item: AptTradeItem | AptTradeItem[] } | "";
  numOfRows: number;
  pageNo: number;
  totalCount: number;
}

/** API 전체 응답 */
export interface MolitApiResponse {
  response: {
    header: {
      resultCode: string;
      resultMsg: string;
    };
    body: MolitApiBody;
  };
}

/** 단지별 집계 데이터 */
export interface AptComplexSummary {
  complexName: string;       // 아파트명
  dong: string;              // 법정동
  buildYear: string;         // 건축년도
  recentPrice: number;       // 최근 거래가 (만원)
  avgPrice: number;          // 평균 거래가 (만원)
  minPrice: number;          // 최저 거래가 (만원)
  maxPrice: number;          // 최고 거래가 (만원)
  tradeCount: number;        // 거래 건수
  avgArea: number;           // 평균 전용면적 (㎡)
  recentTradeDate: string;   // 최근 거래일 (YYYY년 MM월)
  tradeItems: AptTradeItem[]; // 원본 거래 데이터 (최근 5건)
}

/** 구별 시세 요약 */
export interface DistrictTradeSummary {
  districtName: string;
  cortarNo: string;
  lawdCd: string;
  avgPrice: number;          // 구 평균 거래가 (만원)
  minPrice: number;
  maxPrice: number;
  totalTradeCount: number;
  topComplexes: AptComplexSummary[];  // 거래 많은 순 상위 단지
  basePeriod: string;        // 기준 기간 (예: "2025년 1~2월")
}
