"""내 기준 맞춤 후기 요약: POST /ai/review-summary

JSON 형식만 정해둔 상태예요. 구현 전이라 호출하면 501을 돌려줘요.
"""
from fastapi import APIRouter, HTTPException

from app.ai.review_summary.schemas import ReviewSummaryRequest, ReviewSummaryResponse

router = APIRouter(prefix="/ai", tags=["내 기준 맞춤 후기 요약"])


@router.post("/review-summary", response_model=ReviewSummaryResponse)
def review_summary(req: ReviewSummaryRequest):
    raise HTTPException(status_code=501, detail="NOT_IMPLEMENTED_YET")
