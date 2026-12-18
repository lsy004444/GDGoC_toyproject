"""내 기준 맞춤 후기 요약: POST /ai/review-summary 요청·응답 JSON 형식

호출 시점: 후기 작성 직후 (그 매물의 후기 전체를 보냄)
피그마 "후기 탭"(잠김)과 "후기 열람 후" 화면에 맞췄어요.
- 기준 칩 5개를 한 번에 요약해서, 사용자가 칩을 바꿔도 AI를 다시 부르지 않아요.
- 적합도 %는 별점으로 계산하므로(백엔드) 여기에는 없어요.
"""
from typing import Dict, List, Literal

from pydantic import BaseModel

# 기준 칩 5개: 방음, 벌레, 채광, 수압, 집주인
Criterion = Literal["NOISE", "BUGS", "SUNLIGHT", "WATER", "LANDLORD"]


# ---------- 요청: 백엔드 → AI 서버 ----------
class ReviewItem(BaseModel):
    reviewId: int
    content: str  # 한 줄 평 (50자 이내)
    ratings: Dict[Criterion, int] = {}  # 기준별 별점 1~5, 예: {"NOISE": 3, "BUGS": 5}


class ReviewSummaryRequest(BaseModel):
    listingId: int
    reviews: List[ReviewItem]


# ---------- 응답: AI 서버 → 백엔드 ----------
class CriterionSummary(BaseModel):
    criterion: Criterion
    status: Literal["GOOD", "CAUTION", "NEUTRAL"]  # "✓ 좋음" / "⚠ 주의" / 언급 없음
    summary: str  # 예: "옆방 통화 소리까지 들린다는 후기가 2건 있어요"


class ReviewSummaryResponse(BaseModel):
    byCriteria: List[CriterionSummary]  # 기준 5개 모두. 열람 후 "AI 후기 요약" 박스
    etc: str = ""  # "그 외: ..." 한 줄. 열람 후에만 보임
    teaser: str  # 잠긴 박스의 "⚠ 방음 주의 후기 2건이 있어요". 열람 전에 보임
