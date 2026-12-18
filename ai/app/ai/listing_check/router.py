"""허위·광고 매물 필터링: POST /ai/listing-check

JSON 형식만 정해둔 상태예요. 구현 전이라 호출하면 501을 돌려줘요.
"""
from fastapi import APIRouter, HTTPException

from app.ai.listing_check.schemas import ListingCheckRequest, ListingCheckResponse

router = APIRouter(prefix="/ai", tags=["허위·광고 매물 필터링"])


@router.post("/listing-check", response_model=ListingCheckResponse)
def listing_check(req: ListingCheckRequest):
    raise HTTPException(status_code=501, detail="NOT_IMPLEMENTED_YET")
