"""[기능 1] AI 매물 등록 도우미: POST /ai/draft  (담당: 수연)

메모를 받아서 매물 정보와 소개글을 채워 돌려줘요.
Gemini가 실패하면 503을 돌려주고, 앱은 "직접 입력해주세요"로 넘어가요.
"""
import logging
from datetime import date
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.common.gemini import GeminiError, ask_json
from app.ai.draft.schemas import DraftRequest, DraftResponse

router = APIRouter(prefix="/ai", tags=["기능 1. 등록 도우미"])
log = logging.getLogger("uvicorn.error")

PROMPT = (Path(__file__).parent / "draft.txt").read_text(encoding="utf-8")

# 메모에 없으면 null이 될 수 있는 칸. missingFields는 AI 답 대신 이 목록으로 직접 계산해요.
FILLABLE_FIELDS = ["type", "deposit", "monthlyRent", "availableFrom"]
TITLE_MAX = 20


def _fix(res: DraftResponse) -> DraftResponse:
    """프롬프트만으로 100% 지켜지지 않는 규칙을 코드로 한 번 더 맞춰요."""
    # AI가 없는 필드 이름을 만들어내는 경우가 있어서, 실제로 null인 칸으로 다시 계산
    res.missingFields = [f for f in FILLABLE_FIELDS if getattr(res, f) is None]
    # 제목 20자 초과면 20자 안에서 마지막 띄어쓰기 앞까지 자르기
    if res.title and len(res.title) > TITLE_MAX:
        cut = res.title[:TITLE_MAX]
        res.title = cut[: cut.rfind(" ")] if " " in cut else cut
    return res


@router.post("/draft", response_model=DraftResponse)
def draft(req: DraftRequest):
    try:
        prompt = PROMPT.replace("{today}", date.today().isoformat()).replace("{memo}", req.memo)
        raw = ask_json(prompt)
        return _fix(DraftResponse(**raw))
    except (GeminiError, ValidationError, TypeError) as e:
        log.warning("[/ai/draft] AI 실패 → 503: %s", e)  # 실패 이유가 서버 터미널에 찍혀요
        raise HTTPException(status_code=503, detail="AI_UNAVAILABLE")
