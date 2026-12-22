"""내 기준 맞춤 후기 요약: POST /ai/review-summary

Gemini가 실패해도 별점으로 만든 기본 요약을 돌려줘요 (시연 중 503 방지).
"""
import json
import logging

from fastapi import APIRouter

from app.common.gemini import ask_json
from app.review_summary.schemas import CriterionSummary, ReviewSummaryRequest, ReviewSummaryResponse

log = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["내 기준 맞춤 후기 요약"])

LABELS = {"soundproof": "방음", "bug": "벌레", "sunlight": "채광", "water": "수압", "landlord": "집주인"}

PROMPT = """너는 성신여대 자취방 실거주 후기를 요약하는 도우미야.
아래 후기들의 별점(1~5)과 한 줄 평만 보고 요약해. 후기에 없는 내용은 절대 지어내지 마.

[후기 목록]
__REVIEWS__

[규칙]
- byCriteria: soundproof(방음), bug(벌레), sunlight(채광), water(수압), landlord(집주인) 5개를 이 순서로 모두 넣기
- status: 평균 별점이 4 이상이고 불만 언급이 없으면 "GOOD", 평균 2.5 이하이거나 불만 언급이 있으면 "CAUTION", 그 외 "NEUTRAL"
- summary: 해요체 한 문장, 40자 이내. 한 줄 평에 관련 언급이 있으면 그 내용을, 없으면 별점 경향을 말하기
- etc: 5개 기준 밖의 언급(위치, 가격, 넓이 등)을 해요체 한 문장으로. 없으면 ""
- teaser: 열람 전에 보여줄 한 문장(30자 이내). 구체적 내용은 숨기고 주의할 점이나 장점만. 예: "방음 주의 후기가 2건 있어요"

[답 형식]
반드시 { 로 시작하는 JSON 객체 하나로만 답해. 배열로 감싸지 마.
{"teaser":"...","etc":"","byCriteria":[{"criterion":"soundproof","status":"CAUTION","summary":"..."},{"criterion":"bug","status":"GOOD","summary":"..."},{"criterion":"sunlight","status":"NEUTRAL","summary":"..."},{"criterion":"water","status":"CAUTION","summary":"..."},{"criterion":"landlord","status":"GOOD","summary":"..."}]}
"""


def _fallback(req: ReviewSummaryRequest) -> ReviewSummaryResponse:
    """Gemini 없이 별점만으로 만드는 기본 요약"""
    items = []
    for key in LABELS:
        vals = [r.scores[key] for r in req.reviews if key in r.scores]
        avg = sum(vals) / len(vals) if vals else 0.0
        status = "GOOD" if avg >= 4 else "CAUTION" if 0 < avg <= 2.5 else "NEUTRAL"
        word = {"GOOD": "만족스럽다는", "CAUTION": "아쉽다는", "NEUTRAL": "보통이라는"}[status]
        items.append(CriterionSummary(criterion=key, status=status,
                                      summary=f"평균 {avg:.1f}점으로 {word} 평가예요"))
    cautions = [LABELS[i.criterion] for i in items if i.status == "CAUTION"]
    teaser = f"{', '.join(cautions)} 주의 후기가 있어요" if cautions else f"실거주 후기 {len(req.reviews)}건이 있어요"
    return ReviewSummaryResponse(byCriteria=items, etc="", teaser=teaser)


@router.post("/review-summary", response_model=ReviewSummaryResponse)
def review_summary(req: ReviewSummaryRequest):
    if not req.reviews:
        return ReviewSummaryResponse(byCriteria=[], etc="", teaser="")
    base = _fallback(req)
    reviews = [{"comment": r.comment or "", "scores": r.scores} for r in req.reviews]
    try:
        data = ask_json(PROMPT.replace("__REVIEWS__", json.dumps(reviews, ensure_ascii=False)))
        ai = ReviewSummaryResponse(**data)
    except Exception as e:  # Gemini 실패, JSON 형식 오류 모두
        log.warning("[/ai/review-summary] 기본 요약 사용 (%s: %s)", type(e).__name__, e)
        return base
    # AI가 빠뜨린 기준은 기본 요약으로 채우고 순서를 고정
    got = {c.criterion: c for c in ai.byCriteria}
    ai.byCriteria = [got.get(c.criterion, c) for c in base.byCriteria]
    if not ai.teaser.strip():
        ai.teaser = base.teaser
    return ai