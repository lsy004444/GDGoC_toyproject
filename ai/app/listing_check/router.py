"""허위·광고 매물 필터링: POST /ai/listing-check  (담당: 한솜)

1단계 rules.py  : 중복, 반복 글, 연락처, 광고 문구, 금액 불일치를 코드로 검사 → OK / REVIEW / HIDDEN
2단계 Gemini    : 1단계가 OK일 때만, 글의 뜻을 읽어야 아는 문제를 검사 → 최대 REVIEW

- AI는 틀릴 수 있어서 AI 판단만으로는 매물을 숨기지 않아요.
- Gemini가 실패하면 1단계 결과를 그대로 돌려줘요 (503 없음, 등록이 막히지 않아요).
"""
import json
import logging
from pathlib import Path
from typing import List

from fastapi import APIRouter
from pydantic import ValidationError

from app.common.gemini import GeminiError, ask_json
from app.listing_check.rules import run_rules
from app.listing_check.schemas import ListingCheckRequest, ListingCheckResponse, ListingInfo, Reason

router = APIRouter(prefix="/ai", tags=["허위·광고 매물 필터링"])
log = logging.getLogger("uvicorn.error")

PROMPT = (Path(__file__).parent / "check.txt").read_text(encoding="utf-8")


def _squash(text: str) -> str:
    return "".join(text.split())


def ask_ai(listing: ListingInfo) -> List[Reason]:
    """Gemini가 찾은 문제 중, 근거 문장이 실제 매물 글에 있는 것만 돌려줘요."""
    info = json.dumps(listing.model_dump(), ensure_ascii=False)
    data = ask_json(PROMPT.replace("{listing}", info), temperature=0)
    source = _squash("\n".join([listing.title, listing.description or "", *listing.tags]))

    reasons: List[Reason] = []
    issues = data.get("issues")
    for issue in issues if isinstance(issues, list) else []:
        if not isinstance(issue, dict):
            continue
        evidence = _squash(str(issue.get("evidence") or ""))
        if len(evidence) < 2 or evidence not in source:
            continue  # 글에 없는 내용을 지어낸 경우
        try:
            reason = Reason(code=issue.get("code"), message=issue.get("message"))
        except ValidationError:
            continue
        if reason.message.strip() and reason.code not in {r.code for r in reasons}:
            reasons.append(reason)
    return reasons


@router.post("/listing-check", response_model=ListingCheckResponse)
def listing_check(req: ListingCheckRequest):
    verdict, reasons = run_rules(req)
    if verdict != "OK":
        return ListingCheckResponse(verdict=verdict, reasons=reasons)
    try:
        reasons = ask_ai(req.listing)
    except GeminiError as e:
        log.warning("[/ai/listing-check] AI 실패 → 규칙 결과만 사용: %s", e)
        return ListingCheckResponse(verdict="OK")
    return ListingCheckResponse(verdict="REVIEW" if reasons else "OK", reasons=reasons)
