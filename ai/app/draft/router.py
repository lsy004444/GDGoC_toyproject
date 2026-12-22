"""[기능 1] AI 매물 등록 도우미: POST /ai/draft  (담당: 수연)

메모를 받아서 매물 정보와 소개글을 채워 돌려줘요.
Gemini가 실패하면 503을 돌려주고, 앱은 "직접 입력해주세요"로 넘어가요.

시연용 DEMO_MODE=true (.env): 데모 메모 3개는 Gemini가 실패하거나 늦으면
demo_results.json에 저장해 둔 결과(전에 AI가 실제로 만든 답)를 대신 돌려줘요.
"""
import json
import logging
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.common.gemini import GeminiError, ask_json
from app.draft.schemas import DraftRequest, DraftResponse

router = APIRouter(prefix="/ai", tags=["기능 1. 등록 도우미"])
log = logging.getLogger("uvicorn.error")

PROMPT = (Path(__file__).parent / "draft.txt").read_text(encoding="utf-8")

# 메모에 없으면 null이 될 수 있는 칸. missingFields는 AI 답 대신 이 목록으로 직접 계산해요.
FILLABLE_FIELDS = ["type", "deposit", "rent", "availableFrom"]
TITLE_MAX = 20


def _memo_key(memo: str) -> str:
    return "".join(memo.split())  # 띄어쓰기가 달라도 같은 메모로 봐요


DEMO_MODE = os.getenv("DEMO_MODE", "").strip().lower() == "true"
DEMO_WAIT_SEC = 8  # 데모 메모는 이 시간 안에 답이 없으면 저장된 결과를 써요
DEMO_RESULTS = {
    _memo_key(d["memo"]): d["result"]
    for d in json.loads((Path(__file__).parent / "demo_results.json").read_text(encoding="utf-8"))
}
_demo_pool = ThreadPoolExecutor(max_workers=4)


def _fix(res: DraftResponse) -> DraftResponse:
    """프롬프트만으로 100% 지켜지지 않는 규칙을 코드로 한 번 더 맞춰요."""
    # AI가 없는 필드 이름을 만들어내는 경우가 있어서, 실제로 null인 칸으로 다시 계산
    res.missingFields = [f for f in FILLABLE_FIELDS if getattr(res, f) is None]
    # 제목 20자 초과면 20자 안에서 마지막 띄어쓰기 앞까지 자르기
    if res.title and len(res.title) > TITLE_MAX:
        cut = res.title[:TITLE_MAX]
        res.title = cut[: cut.rfind(" ")] if " " in cut else cut
    return res


def _ask_draft(memo: str) -> DraftResponse:
    prompt = PROMPT.replace("{today}", date.today().isoformat()).replace("{memo}", memo)
    return _fix(DraftResponse(**ask_json(prompt)))


@router.post("/draft", response_model=DraftResponse)
def draft(req: DraftRequest):
    saved = DEMO_RESULTS.get(_memo_key(req.memo)) if DEMO_MODE else None
    try:
        if saved:
            return _demo_pool.submit(_ask_draft, req.memo).result(timeout=DEMO_WAIT_SEC)
        return _ask_draft(req.memo)
    except (GeminiError, ValidationError, TypeError, TimeoutError) as e:
        if saved:
            log.warning("[/ai/draft] DEMO_MODE: 저장된 결과 사용 (%s: %s)", type(e).__name__, e)
            return _fix(DraftResponse(**saved))
        log.warning("[/ai/draft] AI 실패 → 503: %s", e)  # 실패 이유가 서버 터미널에 찍혀요
        raise HTTPException(status_code=503, detail="AI_UNAVAILABLE")
