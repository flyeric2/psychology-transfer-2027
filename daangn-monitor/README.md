# 당근마켓 최신 검색결과 대시보드

`https://flyeric2.github.io/psychology-transfer-2027/daangn-monitor/`

## 구성

| 파일 | 역할 |
| --- | --- |
| `keywords.json` | 수집할 검색어(최대 5개), 기준 지역(`성복동-1697`), 거리 계산 기준 좌표 |
| `update.py` | 키워드별로 당근마켓 중고거래 검색 결과를 받아 `data.json` 생성 |
| `data.json` | 화면이 읽는 데이터 (매물·키워드·건수·갱신 시각) |
| `index.html` | 단일 파일 대시보드 (CSS·JS 포함, 외부 라이브러리 없음) |

## 검색어를 바꾸거나 새로 수집할 때

```bash
cd work/psychology-transfer-2027
# 1) keywords.json 의 keywords 배열 수정 (최대 5개)
cd daangn-monitor && python3 update.py
# 2) 확인 후 배포
cd .. && git add daangn-monitor && git commit -m "당근 대시보드: 검색어 갱신" && git push origin main
```

`update.py`는 `requests`만 있으면 되고, 같은 매물이 여러 검색어에 걸리면 `keywords` 배열로 합쳐
카드에 배지로 표시한다. 정렬 기본값은 `boostedAt`(없으면 `createdAt`) 최신순.

## 동작 메모

- 당근 웹 검색(`?in=성복동-1697&q=검색어`)은 지금 지역 한정 없이 전국 매물을 함께 돌려준다.
  그래서 매물 공개 좌표와 기준 좌표(성복동) 사이의 직선거리를 `distanceKm` 으로 계산해 화면에 표시하고,
  거리 필터(3/10/30km)와 `가까운 순` 정렬을 제공한다.
- 목록 썸네일은 CDN 축소본(`s=400x400`)으로 바꿔 쓴다(원본은 `thumbnailOriginal`).
- 화면에서 검색어를 추가/삭제하면 `localStorage`에만 저장된다. 아직 수집되지 않은 검색어는
  "당근마켓에서 지금 검색하기" 링크와 "수집 요청 문구 복사" 버튼으로 안내한다.
- 정적 페이지라 브라우저에서 당근마켓을 직접 호출하지 못한다(CORS). 새 검색어 반영은 `update.py` 실행이 필요하다.
- 화면은 자동 갱신하지 않는다. 헤더의 **↻ 업데이트** 버튼을 누르면 `data.json?t=…`를 `cache: no-store`로
  다시 받아 목록·검색어별 건수·기준 시각을 즉시 다시 그린다. 누르는 동안 버튼은 `업데이트 중...`으로 비활성되고,
  끝나면 `최신 데이터 반영 완료 (N건) · 기준 …` 안내가 잠시 뜬다. 아직 `data.json`에 없는 검색어가 있으면
  그 이름과 함께 피팀장 수집 요청·당근 실시간 검색 바로가기를 안내한다.
