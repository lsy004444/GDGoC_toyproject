"""AI 매물 등록 도우미: POST /ai/draft 요청·응답 JSON 형식

피그마 "3 매물 등록 · AI 결과" 화면에서 AI가 채우는 칸과 맞췄어요.
주소, 사진, 기준 캠퍼스, 즉시 입주, 종료일, 연락 링크는 사용자가 직접 입력하는 칸이라 AI가 채우지 않아요.
"""
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


# ---------- 요청: 백엔드 → AI 서버 ----------
class DraftRequest(BaseModel):
    memo: str = Field(
        ...,
        min_length=2,
        max_length=1000,
        examples=["정문 7분, 45/500, 벌레 없고 햇빛 잘 듦, 방음 약함, 2월 양도"],
    )


# ---------- 응답: AI 서버 → 백엔드 ----------
class DraftResponse(BaseModel):
    title: Optional[str] = None  # 제목
    type: Optional[Literal["TRANSFER", "SHORT_2W", "SHORT_1M", "SHORT_3M", "ROOMMATE"]] = None
    # 유형: 양도 / 단기 2주 이하 / 단기 2주~1달 / 단기 1달~3달 / 룸메
    deposit: Optional[int] = None  # 보증금 (만원)
    rent: Optional[int] = None  # 월세 (만원)
    availableFrom: Optional[str] = None  # 입주 가능일 "YYYY-MM-DD", 일을 모르면 "YYYY-MM"
    tags: List[str] = []  # 태그
    description: Optional[str] = None  # 설명
    missingFields: List[str] = []  # 메모에 없어서 못 채운 칸
