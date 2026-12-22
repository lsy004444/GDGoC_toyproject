"""Gemini 공통 모듈 (한솜님과 공유하는 파일)

사용법:
    from app.common.gemini import ask_json, GeminiError

    try:
        result = ask_json("...프롬프트...")   # dict 로 돌려줘요
    except GeminiError:
        # 키가 없거나, Gemini가 실패했거나, 시간이 초과됐거나, JSON이 아닌 답이 온 경우
        raise HTTPException(status_code=503, detail="AI_UNAVAILABLE")
"""
import json
import os
import time

from dotenv import load_dotenv
from google import genai
from google.genai import errors, types

load_dotenv()

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")  # 무료 티어 정식 모델 (2026-12 기준)
TIMEOUT_MS = 20_000  # 20초 안에 답이 없으면 실패로 처리해요
RETRY_WAITS = [1, 2]  # Gemini 서버 오류(5xx)면 1초, 2초 쉬고 최대 2번 더 시도해요

_client = None


class GeminiError(Exception):
    """Gemini 호출이 실패했을 때 나는 에러. router.py에서 잡아서 503으로 바꿔요."""


def _get_client():
    # 키가 없어도 서버(/health)는 켜지도록, 처음 호출할 때 만들어요.
    global _client
    if _client is None:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key or api_key.startswith("여기에"):
            raise GeminiError("GEMINI_API_KEY가 .env에 없어요.")
        _client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=TIMEOUT_MS))
    return _client


def ask_json(prompt: str, temperature: float = 0.2) -> dict:
    """프롬프트를 보내고, Gemini의 JSON 답을 dict로 돌려줘요."""
    client = _get_client()
    for attempt in range(1 + len(RETRY_WAITS)):
        try:
            res = client.models.generate_content(
                model=MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",  # JSON으로만 답하게
                    temperature=temperature,  # 낮을수록 답이 일정해요
                ),
            )
            data = json.loads(res.text)
            break
        except errors.ServerError as e:  # Gemini 서버 쪽 일시 오류(예: 503 사용량 몰림) → 잠깐 쉬고 다시 시도
            if attempt < len(RETRY_WAITS):
                time.sleep(RETRY_WAITS[attempt])
                continue
            raise GeminiError(f"{type(e).__name__}: {e}") from e
        except Exception as e:  # 네트워크 오류, 시간 초과, 할당량 초과, 잘못된 키·모델, JSON 파싱 실패 등
            raise GeminiError(f"{type(e).__name__}: {e}") from e

    # [ {...} ]처럼 배열로 한 번 감싸서 온 경우는 꺼내서 씀
    if isinstance(data, list) and len(data) == 1 and isinstance(data[0], dict):
        data = data[0]

    if not isinstance(data, dict):
        raise GeminiError("Gemini 답이 JSON 객체가 아니에요.")
    return data
