"""AI 서버 시작점"""
from fastapi import FastAPI

from app.ai.draft.router import router as draft_router
from app.ai.listing_check.router import router as listing_check_router
from app.ai.review_summary.router import router as review_summary_router

app = FastAPI(title="성신 매물 공유 AI 서버")

app.include_router(draft_router)  # 등록 도우미: POST /ai/draft
app.include_router(listing_check_router)  # 허위·광고 필터링: POST /ai/listing-check (형식만)
app.include_router(review_summary_router)  # 맞춤 후기 요약: POST /ai/review-summary (형식만)


@app.get("/health")
def health():
    return {"status": "ok"}
