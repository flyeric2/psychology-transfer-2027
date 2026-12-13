#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
당근마켓 최신 검색 결과 수집기
- keywords.json 의 검색어(최대 5개)를 순회하며 당근마켓 중고거래 검색 결과를 수집한다.
- 결과는 같은 폴더의 data.json 으로 저장한다.
- 사용법: python3 update.py
"""
import json
import math
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

import requests

BASE_DIR = Path(__file__).resolve().parent
KEYWORDS_PATH = BASE_DIR / "keywords.json"
DATA_PATH = BASE_DIR / "data.json"

MAX_KEYWORDS = 5
PER_KEYWORD_LIMIT = 60

SEARCH_URL = "https://www.daangn.com/kr/search/buy-sell/?in={region}&q={query}"
ARTICLE_URL = "https://www.daangn.com{href}"

KST = timezone(timedelta(hours=9))

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
}

REMIX_RE = re.compile(r"window\.__remixContext\s*=\s*(\{.*?\});\s*</script>", re.S)


def load_config():
    with KEYWORDS_PATH.open(encoding="utf-8") as f:
        cfg = json.load(f)
    keywords = []
    for kw in cfg.get("keywords", []):
        kw = (kw or "").strip()
        if kw and kw not in keywords:
            keywords.append(kw)
    keywords = keywords[:MAX_KEYWORDS]
    center = cfg.get("center") or {}
    try:
        center = {"lat": float(center["lat"]), "lng": float(center["lng"])}
    except (KeyError, TypeError, ValueError):
        center = {"lat": 37.3164878, "lng": 127.0690422}
    return (
        keywords,
        cfg.get("region") or "성복동-1697",
        cfg.get("regionName") or "수지구 성복동",
        center,
    )


def fetch_search(keyword, region, session, center):
    url = SEARCH_URL.format(region=quote(region, safe="-"), query=quote(keyword))
    last_err = None
    for attempt in range(2):
        try:
            res = session.get(url, headers=HEADERS, timeout=25)
            if res.status_code != 200:
                last_err = f"HTTP {res.status_code}"
            else:
                return parse_articles(res.content.decode("utf-8", "replace"), keyword, region, center)
        except Exception as exc:  # noqa: BLE001
            last_err = f"{type(exc).__name__}: {exc}"
        time.sleep(1.0 + attempt)
    raise RuntimeError(last_err or "unknown error")


def parse_articles(html, keyword, region, center):
    match = REMIX_RE.search(html)
    if not match:
        raise RuntimeError("검색 결과 데이터(window.__remixContext)를 찾지 못했습니다")
    ctx = json.loads(match.group(1))
    loader = ctx.get("state", {}).get("loaderData", {})
    shell = loader.get("routes/_buy-sell-shell") or {}
    raw = shell.get("buySellArticles") or []
    region_info = shell.get("searchRegion") or {}
    items = []
    for idx, art in enumerate(raw[:PER_KEYWORD_LIMIT]):
        href = art.get("href") or art.get("id") or ""
        if not href.startswith("/kr/"):
            continue
        price_raw = art.get("price")
        price_num = None
        if isinstance(price_raw, str) and price_raw.strip().isdigit():
            price_num = int(price_raw.strip())
        elif isinstance(price_raw, int):
            price_num = price_raw
        content = (art.get("content") or "").replace("\r", " ").strip()
        summary = re.sub(r"\s+", " ", content)[:100]
        items.append(
            {
                "id": href,
                "title": (art.get("title") or "").strip(),
                "price": price_num if price_num is not None else (price_raw or ""),
                "priceText": format_price(price_num if price_num is not None else price_raw),
                "thumbnail": optimize_thumb(art.get("thumbnail") or ""),
                "thumbnailOriginal": art.get("thumbnail") or "",
                "status": art.get("status") or "",
                "regionName": (art.get("region") or {}).get("name") or "",
                "createdAt": art.get("createdAt") or "",
                "boostedAt": art.get("boostedAt") or "",
                "url": ARTICLE_URL.format(href=href),
                "summary": summary,
                "keywords": [keyword],
                "searchRank": idx,
                "distanceKm": distance_km(art.get("contentCoordinates"), center),
            }
        )
    return {
        "keyword": keyword,
        "items": items,
        "regionName": region_info.get("fullName") or region,
        "total": len(raw),
    }


def optimize_thumb(url):
    """목록용으로 작은 썸네일(400x400)을 쓴다. 같은 이미지의 축소본이라 로딩이 10배 이상 빠르다."""
    if not url:
        return ""
    return url.replace("s=1440x1440", "s=400x400").replace("q=95", "q=80")


def distance_km(coords, center):
    """매물 좌표(들)의 중심에서 기준 동네까지의 직선 거리(km). 좌표가 없으면 None."""
    if not coords:
        return None
    pts = []
    for c in coords:
        try:
            pts.append((float(c["latitude"]), float(c["longitude"])))
        except (KeyError, TypeError, ValueError):
            continue
    if not pts:
        return None
    lat = sum(p[0] for p in pts) / len(pts)
    lng = sum(p[1] for p in pts) / len(pts)
    r = 6371.0
    p1, p2 = math.radians(center["lat"]), math.radians(lat)
    dphi = math.radians(lat - center["lat"])
    dlam = math.radians(lng - center["lng"])
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlam / 2) ** 2
    return round(2 * r * math.asin(math.sqrt(a)), 1)


def format_price(price):
    if isinstance(price, int):
        if price == 0:
            return "나눔"
        return f"{price:,}원"
    if isinstance(price, str):
        p = price.strip()
        if p.isdigit():
            return "나눔" if int(p) == 0 else f"{int(p):,}원"
        return p or "가격 미정"
    return "가격 미정"


def sort_key(item):
    return item.get("boostedAt") or item.get("createdAt") or ""


def build_data():
    keywords, region, region_name, center = load_config()
    session = requests.Session()
    merged = {}
    counts = {}
    errors = []
    region_full = ""

    for kw in keywords:
        try:
            result = fetch_search(kw, region, session, center)
        except Exception as exc:  # noqa: BLE001
            errors.append({"keyword": kw, "error": str(exc)})
            counts[kw] = 0
            print(f"[FAIL] {kw}: {exc}", file=sys.stderr)
            continue
        counts[kw] = len(result["items"])
        if result.get("regionName") and not region_full:
            region_full = result["regionName"]
        print(f"[OK] {kw}: {len(result['items'])}건 수집 (검색 결과 {result['total']}건)")
        for item in result["items"]:
            if item["id"] in merged:
                if kw not in merged[item["id"]]["keywords"]:
                    merged[item["id"]]["keywords"].append(kw)
                # 당근 검색 결과 순서(가까운 동네 우선) 중 가장 앞선 순서를 남긴다
                prev_rank = merged[item["id"]].get("searchRank")
                if prev_rank is None or item["searchRank"] < prev_rank:
                    merged[item["id"]]["searchRank"] = item["searchRank"]
                if merged[item["id"]].get("distanceKm") is None and item.get("distanceKm") is not None:
                    merged[item["id"]]["distanceKm"] = item["distanceKm"]
                # 더 최신 정보로 갱신
                prev = merged[item["id"]]
                if sort_key(item) > sort_key(prev):
                    keep_kw = prev["keywords"]
                    keep_rank = prev["searchRank"]
                    prev.update(item)
                    prev["keywords"] = keep_kw
                    prev["searchRank"] = keep_rank
            else:
                merged[item["id"]] = item
        time.sleep(0.6)

    items = sorted(merged.values(), key=sort_key, reverse=True)
    # 표시용 순번 부여
    for idx, item in enumerate(items, 1):
        item["rank"] = idx

    now = datetime.now(KST)
    data = {
        "updatedAt": now.isoformat(timespec="seconds"),
        "updatedAtText": now.strftime("%Y-%m-%d %H:%M"),
        "region": region,
        "regionName": region_name,
        "regionFullName": region_full,
        "center": center,
        "keywords": keywords,
        "countsByKeyword": counts,
        "items": items,
        "count": len(items),
        "errors": errors,
    }
    return data


def main():
    data = build_data()
    with DATA_PATH.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(
        f"저장 완료: {DATA_PATH.name} · 통합 {data['count']}건 · "
        f"검색어 {len(data['keywords'])}개 · 기준 {data['updatedAtText']} KST"
    )
    if data["errors"]:
        print(f"실패한 검색어 {len(data['errors'])}개: {data['errors']}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
