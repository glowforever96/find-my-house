import { SeoulDistrict } from "@/types/naver";

/** 서울 25개 구(행정구역) 좌표 및 네이버 부동산 코드 */
export const SEOUL_DISTRICTS: SeoulDistrict[] = [
  { name: "강남구", cortarNo: "1168000000", lat: 37.5172, lng: 127.0473 },
  { name: "강동구", cortarNo: "1174000000", lat: 37.5301, lng: 127.1238 },
  { name: "강북구", cortarNo: "1130500000", lat: 37.6396, lng: 127.0253 },
  { name: "강서구", cortarNo: "1150000000", lat: 37.5509, lng: 126.8495 },
  { name: "관악구", cortarNo: "1162000000", lat: 37.4784, lng: 126.9516 },
  { name: "광진구", cortarNo: "1121500000", lat: 37.5384, lng: 127.0822 },
  { name: "구로구", cortarNo: "1153000000", lat: 37.4954, lng: 126.8874 },
  { name: "금천구", cortarNo: "1154500000", lat: 37.4569, lng: 126.8955 },
  { name: "노원구", cortarNo: "1135000000", lat: 37.6542, lng: 127.0568 },
  { name: "도봉구", cortarNo: "1132000000", lat: 37.6688, lng: 127.0471 },
  { name: "동대문구", cortarNo: "1123000000", lat: 37.5744, lng: 127.0396 },
  { name: "동작구", cortarNo: "1159000000", lat: 37.5124, lng: 126.9395 },
  { name: "마포구", cortarNo: "1144000000", lat: 37.5664, lng: 126.9018 },
  { name: "서대문구", cortarNo: "1141000000", lat: 37.5791, lng: 126.9368 },
  { name: "서초구", cortarNo: "1165000000", lat: 37.4837, lng: 127.0324 },
  { name: "성동구", cortarNo: "1120000000", lat: 37.5633, lng: 127.0371 },
  { name: "성북구", cortarNo: "1129000000", lat: 37.5894, lng: 127.0167 },
  { name: "송파구", cortarNo: "1171000000", lat: 37.5145, lng: 127.1059 },
  { name: "양천구", cortarNo: "1147000000", lat: 37.5169, lng: 126.8664 },
  { name: "영등포구", cortarNo: "1156000000", lat: 37.5264, lng: 126.8963 },
  { name: "용산구", cortarNo: "1117000000", lat: 37.5324, lng: 126.9903 },
  { name: "은평구", cortarNo: "1138000000", lat: 37.6026, lng: 126.9291 },
  { name: "종로구", cortarNo: "1111000000", lat: 37.5730, lng: 126.9794 },
  { name: "중구", cortarNo: "1114000000", lat: 37.5640, lng: 126.9979 },
  { name: "중랑구", cortarNo: "1126000000", lat: 37.6063, lng: 127.0925 },
];

/** 구 이름으로 검색 */
export function findDistrictByName(name: string): SeoulDistrict | undefined {
  return SEOUL_DISTRICTS.find((d) => d.name === name);
}

/** 가격을 한국 단위로 포맷 (억/만원) */
export function formatKoreanPrice(price: number): string {
  if (price <= 0) return "-";
  if (price >= 10000) {
    const eok = Math.floor(price / 10000);
    const man = price % 10000;
    if (man === 0) return `${eok}억`;
    return `${eok}억 ${man.toLocaleString()}만`;
  }
  return `${price.toLocaleString()}만`;
}

/** 면적을 평으로 변환 */
export function sqmToPyeong(sqm: number): number {
  return Math.round(sqm / 3.3058);
}
