"""허위·광고 매물 필터링: POST /ai/listing-check 요청·응답 JSON 형식

호출 시점: 매물 등록 직후(CREATED), 신고 3건 쌓였을 때(REPORTED)
"""
from typing import List, Literal, Optional

from pydantic import BaseModel


# ---------- 요청: 백엔드 → AI 서버 ----------
class ListingInfo(BaseModel):
    title: str
    description: Optional[str] = None  # 설명 없이 등록한 매물도 받음
    type: Optional[str] = None
    deposit: Optional[int] = None  # 만원
    rent: Optional[int] = None  # 만원
    tags: List[str] = []


class SimilarListing(BaseModel):
    listingId: int
    title: str
    description: Optional[str] = None  # 설명 없이 등록한 매물도 받음


class Report(BaseModel):
    # 피그마 "2-3 신고" 화면의 사유 5개: 허위 매물 / 이미 거래됨 / 연락 링크 오류 / 부적절한 내용 / 기타
    reason: Literal["FAKE", "ALREADY_DEALT", "BROKEN_LINK", "INAPPROPRIATE", "ETC"]
    detail: Optional[str] = None  # 상세 내용 (선택)


class ListingCheckRequest(BaseModel):
    listingId: int
    trigger: Literal["CREATED", "REPORTED"]  # 등록 직후 / 신고 3건
    listing: ListingInfo
    similarListings: List[SimilarListing] = []  # 중복 비교용, 백엔드가 골라서 보내줌
    reports: List[Report] = []  # 신고 내용 (trigger가 REPORTED일 때)


# ---------- 응답: AI 서버 → 백엔드 ----------
class Reason(BaseModel):
    code: Literal["DUPLICATE", "REPEATED_AD", "MISMATCH", "EXTERNAL_CONTACT", "ETC"]
    message: str


class ListingCheckResponse(BaseModel):
    verdict: Literal["OK", "REVIEW", "HIDDEN"]  # 정상 / "⚠ 확인 필요" 배지 / 목록에서 숨김
    reasons: List[Reason] = []
