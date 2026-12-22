"""python -m pytest tests  (ai 폴더에서, API 키 필요 없음)"""
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.common.gemini import GeminiError
from app.listing_check import router as lc
from app.listing_check.rules import run_rules
from app.main import app
from tests.evaluate import to_request

client = TestClient(app)
CASES = json.loads((Path(__file__).parent / "cases.json").read_text(encoding="utf-8"))
RULE_CASES = [c for c in CASES if not c.get("needsAi")]


def body(description="정문에서 가깝고 조용해요", **listing):
    base = {"title": "원룸 양도", "description": description, "type": "TRANSFER", "deposit": 500, "rent": 45, "tags": []}
    return {"listingId": 1, "trigger": "CREATED", "listing": {**base, **listing}, "similarListings": [], "reports": []}


def post(monkeypatch, payload, ai):
    def fake(prompt, temperature=0.2):
        if isinstance(ai, Exception):
            raise ai
        return ai
    monkeypatch.setattr(lc, "ask_json", fake)
    res = client.post("/ai/listing-check", json=payload)
    assert res.status_code == 200
    return res.json()


@pytest.mark.parametrize("case", RULE_CASES, ids=lambda c: c["id"])
def test_rule_cases(case):
    assert run_rules(to_request(case, 0))[0] == case["expected"]


@pytest.mark.parametrize("text", [
    "지하철 4호선 라인이라 편해요", "텔레그램은 안 써요", "카톡 id는 채팅에서 알려드려요", "월세 40~45 조율 가능",
    "공인중개사 통해 안전하게 계약해요", "2026/12부터 비어요", "월세 10만원 할인해서 45만원", "월세 450,000원",
    "집 보기 전 계약금 걸지 마세요", "보증금 300까지 조절 가능", "보증금 5백만원", "관리비 포함 월세 50 (월세 45+관리비 5)",
])
def test_no_false_alarm(monkeypatch, text):
    assert post(monkeypatch, body(text), {"issues": []})["verdict"] == "OK"


@pytest.mark.parametrize("text", [
    "O1O-1234-5678", "010.1234.5678", "공일공 일이삼사 오육칠팔", "kakao: room123", "선입금 안 하면 못 보여드려요",
    "선입금하시면 문제 없어요", "월세 60만원", "보증금 1억 2천",
])
def test_caught(monkeypatch, text):
    assert post(monkeypatch, body(text), {"issues": []})["verdict"] == "REVIEW"


def test_ai_can_only_review(monkeypatch):
    issue = {"code": "MISMATCH", "evidence": "정문에서 가깝고", "message": "내용이 달라 보여요"}
    assert post(monkeypatch, body(), {"issues": [issue]}) == {
        "verdict": "REVIEW", "reasons": [{"code": "MISMATCH", "message": "내용이 달라 보여요"}]}


@pytest.mark.parametrize("ai", [
    {"issues": [{"code": "MISMATCH", "evidence": "글에 없는 문장", "message": "지어낸 근거"}]},
    {"issues": [{"code": "UNKNOWN", "evidence": "정문에서", "message": "없는 코드"}]},
    {"issues": "이상한 답"}, {"issues": [None, "x"]}, {}, GeminiError("시간 초과"),
])
def test_bad_ai_answer_is_ignored(monkeypatch, ai):
    assert post(monkeypatch, body(), ai) == {"verdict": "OK", "reasons": []}


def test_rules_work_without_ai(monkeypatch):
    res = post(monkeypatch, body("010-1234-5678로 연락 주세요"), GeminiError("키 없음"))
    assert res["verdict"] == "REVIEW" and res["reasons"][0]["code"] == "EXTERNAL_CONTACT"
