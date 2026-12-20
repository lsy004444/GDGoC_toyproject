"""
대방어 시드 데이터 입력 스크립트
- seed_data.csv(구글폼 응답 정리본) 한 줄 = 매물 1개 + 후기 1개
- 실행 전: Docker MySQL + 백엔드(localhost:8080) 켜기
- 실행: python seed.py            (실제 입력)
        python seed.py --dry-run  (서버 호출 없이 변환 결과만 확인)
- 사진: seed_images/ 폴더에 jpg/png를 넣어두면 그걸 쓰고, 없으면 단색 임시 사진을 만들어 써요
"""
import csv
import io
import math
import random
import struct
import sys
import zlib
from pathlib import Path

BASE_URL = "http://localhost:8080"
DIR = Path(__file__).parent
CSV_PATH = DIR / "seed_data.csv"
IMAGE_DIR = DIR / "seed_images"

# GeoUtils.java의 정문 좌표와 똑같이 맞추기 (도보 시간이 폼 응답과 맞게 배치돼요)
GATES = {
    "SUJEONG": (37.5913, 127.0221),
    "UNJEONG": (37.6322, 127.0218),
}

PASSWORD = "seed1234"
OWNER = {"email": "seed.owner@sungshin.ac.kr", "nickname": "자취선배", "campus": "SUJEONG"}
REVIEWER = {"email": "seed.review@sungshin.ac.kr", "nickname": "실거주생", "campus": "SUJEONG"}

# ── 변환 규칙 ─────────────────────────────────────────
CAMPUS = {"수정캠퍼스": "SUJEONG", "운정그린캠퍼스": "UNJEONG"}

# 위치 → 대략적인 방향 기준점 (정문에서 이 방향으로, 도보 시간만큼 떨어뜨려 배치)
AREA = {
    "성신여대입구역 근처": (37.5927, 127.0165, "성북구"),
    "성신여대 정문 근처": (37.5913, 127.0222, "성북구"),
    "성신여대 중문 근처": (37.5925, 127.0215, "성북구"),
    "안암동": (37.5860, 127.0290, "성북구"),
    "보문동": (37.5850, 127.0200, "성북구"),
    "보문역 근처": (37.5852, 127.0193, "성북구"),
    "돈암동": (37.5950, 127.0195, "성북구"),
    "신설동": (37.5750, 127.0250, "동대문구"),
    "수유역 근처": (37.6380, 127.0257, "강북구"),
    "수유동": (37.6400, 127.0200, "강북구"),
    "미아역 근처": (37.6268, 127.0260, "강북구"),
    "미아동": (37.6230, 127.0220, "강북구"),
    "미아사거리역 근처": (37.6133, 127.0302, "강북구"),
}

WALK = {"5분 이내": 4, "5~10분": 8, "10~15분": 12, "15~20분": 17, "20분 이상": 22}  # 분
DEPOSIT = {"500만 원 미만": 300, "500~1,000만 원": 500, "1,000만 원 이상": 1000}  # 만원
RENT = {"40만 원 미만": 35, "40~50만 원": 45, "50~60만 원": 55, "50~60만원": 55,
        "60~70만 원": 65, "70만 원 이상": 75, "없음 (전세)": 0}
JEONSE_DEPOSIT = 15000
STAY_MONTHS = {"6개월 미만": 3, "6개월~1년": 9, "1~2년": 18, "2년 이상": 30}
LAST_STAY = {"현재 거주 중": (2026, 12), "2025년": (2025, 12), "2024년": (2024, 12)}


def clip(text, n):
    text = " ".join(text.split())
    return text if len(text) <= n else text[: n - 1] + "…"


def place(campus, area, minutes, rnd):
    """정문에서 위치 방향으로, 도보 시간에 맞는 거리만큼 떨어진 좌표"""
    glat, glng = GATES[campus]
    alat, alng = AREA[area][:2]
    dy = alat - glat
    dx = (alng - glng) * math.cos(math.radians(glat))
    angle = math.atan2(dy, dx) if abs(dy) + abs(dx) > 1e-4 else rnd.uniform(0, 2 * math.pi)
    angle += rnd.uniform(-0.35, 0.35)  # 같은 위치끼리 겹치지 않게
    meters = minutes * 80 / 1.3 * rnd.uniform(0.85, 1.0)
    deg = meters / 111_000
    return (round(glat + deg * math.sin(angle), 6),
            round(glng + deg * math.cos(angle) / math.cos(math.radians(glat)), 6))


def month_minus(y, m, k):
    t = y * 12 + (m - 1) - k
    return f"{t // 12:04d}-{t % 12 + 1:02d}"


def convert(row, idx, rnd):
    campus = CAMPUS[row["캠퍼스"].strip()]
    area = row["위치"].strip()
    room = row["방 형태"].strip()
    minutes = WALK[row["도보 시간"].strip()]
    rent = RENT[row["월세"].strip()]
    deposit = JEONSE_DEPOSIT if rent == 0 else DEPOSIT.get(row["보증금"].strip(), 1000)
    lat, lng = place(campus, area, minutes, rnd)

    tags = [t.strip() for t in row["태그"].split(",") if t.strip()]
    tags = ([room] + [t for t in tags if t != room])[:10]
    transfer = row["양도 중"].strip() == "예"
    move_in = row["입주 가능일"].strip() or None

    good = " ".join(row["좋았던 점"].split())
    bad = " ".join(row["아쉬웠던 점"].split())
    description = f"관리비 {row['관리비'].strip()}.\n좋았던 점: {good}\n아쉬운 점: {bad}"

    listing = {
        "title": clip(f"{area} {room}" + (" 양도" if transfer else ""), 50),
        "type": "TRANSFER",
        "deposit": deposit,
        "rent": rent,
        "moveInDate": move_in,
        "moveInImmediately": not move_in,  # 백엔드 규칙: 입주일이 없으면 즉시 입주여야 함
        "address": f"서울 {AREA[area][2]} {area}",
        "lat": lat,
        "lng": lng,
        "campus": campus,
        "images": [],
        "tags": tags,
        "description": description,
        "contactLink": f"https://open.kakao.com/o/seed{idx:02d}",
    }

    one_line = row["한 줄 평"].strip()
    if not one_line or one_line == "미응답":
        one_line = good
    y, m = LAST_STAY.get(row["마지막 거주 시기"].strip(), (2025, 12))
    review = {
        "scores": {k: int(row[c]) for k, c in
                   [("soundproof", "방음"), ("bug", "벌레"), ("sunlight", "채광"),
                    ("water", "수압"), ("landlord", "집주인")]},
        "comment": clip(one_line, 50),
        "periodStart": month_minus(y, m, STAY_MONTHS[row["거주 기간"].strip()]),
        "periodEnd": f"{y:04d}-{m:02d}",
    }
    return listing, review


# ── 임시 사진 (외부 라이브러리 없이 단색 PNG) ─────────────
def solid_png(rgb, w=800, h=600):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def image_files():
    files = []
    if IMAGE_DIR.exists():
        files = [(p.name, p.read_bytes(), "image/png" if p.suffix.lower() == ".png" else "image/jpeg")
                 for p in sorted(IMAGE_DIR.iterdir()) if p.suffix.lower() in (".jpg", ".jpeg", ".png")]
    if len(files) < 3:
        colors = [(232, 222, 205), (205, 220, 232), (222, 232, 205),
                  (240, 215, 215), (215, 215, 240), (235, 235, 235)]
        files = [(f"sample{i}.png", solid_png(c), "image/png") for i, c in enumerate(colors, 1)]
    return files


# ── API 호출 ─────────────────────────────────────────
def call(s, method, path, token=None, **kw):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    r = s.request(method, BASE_URL + path, headers=headers, timeout=30, **kw)
    body = r.json() if r.content else {}
    if not r.ok or not body.get("success", False):
        raise RuntimeError(f"{method} {path} 실패 ({r.status_code}): {body.get('message') or r.text[:200]}")
    return body.get("data")


def login_or_signup(s, acc):
    try:
        return call(s, "POST", "/auth/login", json={"email": acc["email"], "password": PASSWORD})["accessToken"]
    except RuntimeError:
        pass
    print(f"\n[{acc['email']}] 가입을 진행해요")
    call(s, "POST", "/auth/email/send", json={"email": acc["email"]})
    code = input("  백엔드 콘솔의 '[메일 인증] ... 인증코드: ??????' 6자리를 입력하세요: ").strip()
    call(s, "POST", "/auth/email/verify", json={"email": acc["email"], "code": code})
    call(s, "POST", "/auth/signup", json={
        "email": acc["email"], "password": PASSWORD, "nickname": acc["nickname"],
        "campus": acc["campus"], "agreeTerms": True, "agreePrivacy": True})
    return call(s, "POST", "/auth/login", json={"email": acc["email"], "password": PASSWORD})["accessToken"]


def main():
    dry = "--dry-run" in sys.argv
    rnd = random.Random(42)  # 매번 같은 좌표가 나오게
    with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    data = [convert(r, i, rnd) for i, r in enumerate(rows, 1)]

    if dry:
        import json
        for listing, review in data:
            print(json.dumps({"listing": listing, "review": review}, ensure_ascii=False, indent=2))
        print(f"\n총 {len(data)}건 변환 완료 (서버 호출 안 함)")
        return

    import requests
    s = requests.Session()
    owner = login_or_signup(s, OWNER)
    reviewer = login_or_signup(s, REVIEWER)

    print("\n사진 업로드 중...")
    urls = []
    for name, content, mime in image_files():
        urls.append(call(s, "POST", "/images", owner, files={"file": (name, io.BytesIO(content), mime)})["url"])

    for i, (listing, review) in enumerate(data):
        listing["images"] = [urls[(i * 3 + k) % len(urls)] for k in range(3)]
        saved = call(s, "POST", "/listings", owner, json=listing)
        call(s, "POST", f"/listings/{saved['listingId']}/reviews", reviewer, json=review)
        print(f"  {i + 1:2d}. #{saved['listingId']} {listing['title']} (도보 {saved['walkMinutes']}분)")

    print(f"\n완료! 매물 {len(data)}개 + 후기 {len(data)}개")
    print(f"계정: {OWNER['email']}, {REVIEWER['email']} / 비밀번호 {PASSWORD}")


if __name__ == "__main__":
    main()
