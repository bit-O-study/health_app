/**
 * 초성 검색 — 'ㄷㄱㅅ' 로 '닭가슴살'을 찾는다(2026-12-08, 폰 자판에서 가장 빠른 입력).
 * 순수 함수: 서버 검색(searchFoods)과 테스트가 같이 쓴다.
 */
const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

/** 완성형 한글은 초성으로, 나머지 글자는 그대로. */
export function chosungOf(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0) - 0xac00;
    out += code >= 0 && code < 11172 ? CHO[Math.floor(code / 588)] : ch;
  }
  return out;
}

/** 검색어가 초성(ㄱ~ㅎ)으로만 되어 있나 — 두 글자 이상일 때만 초성 검색으로 본다. */
export function isChosungQuery(q: string): boolean {
  return q.length >= 2 && /^[ㄱ-ㅎ]+$/.test(q);
}

/** 이름이 초성 검색어와 맞나(공백 무시, 부분일치). */
export function matchesChosung(name: string, q: string): boolean {
  return chosungOf(name.replace(/\s+/g, "")).includes(q);
}
