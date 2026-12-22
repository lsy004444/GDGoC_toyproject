"""필터링 검증: 예시 매물(cases.json)을 돌려서 정답과 비교하고 결과표를 만들어요.

ai 폴더에서:
    python -m tests.evaluate --no-ai   규칙만 (API 키 필요 없음)
    python -m tests.evaluate           규칙 + Gemini (.env에 GEMINI_API_KEY 필요)

결과는 화면에 나오고 tests/result_rules.md 또는 tests/result_ai.md로 저장돼요.
"""
import json
import os
import sys
import time
from pathlib import Path

from app.common.gemini import GeminiError
from app.listing_check.router import ask_ai
from app.listing_check.rules import run_rules
from app.listing_check.schemas import ListingCheckRequest

DIR = Path(__file__).parent
WAIT = float(os.getenv("EVAL_WAIT_SEC", "5"))  # 무료 티어 분당 호출 제한을 피하려고 쉬는 시간


def to_request(case: dict, no: int) -> ListingCheckRequest:
    reports = [{"reason": r} for r in case.get("reports", [])]
    return ListingCheckRequest(
        listingId=1000 + no, trigger="REPORTED" if reports else "CREATED", listing=case["listing"],
        similarListings=[{"listingId": i + 1, **s} for i, s in enumerate(case.get("similar", []))],
        reports=reports)


def judge(req: ListingCheckRequest, use_ai: bool):
    verdict, reasons = run_rules(req)
    if verdict == "OK" and use_ai:
        reasons = ask_ai(req.listing)
        verdict = "REVIEW" if reasons else "OK"
        time.sleep(WAIT)
    return verdict, reasons


def main() -> int:
    use_ai = "--no-ai" not in sys.argv
    cases = json.loads((DIR / "cases.json").read_text(encoding="utf-8"))
    rows, failed = [], []
    for no, case in enumerate(cases):
        try:
            verdict, reasons = judge(to_request(case, no), use_ai)
        except GeminiError as e:  # AI 실패를 "정상"으로 세면 결과가 틀어지므로 따로 셈
            print(f"{case['id']} AI 실패: {e}")
            failed.append(case["id"])
            continue
        rows.append((case, verdict, reasons))

    normal = [r for r in rows if r[0]["expected"] == "OK"]
    bad = [r for r in rows if r[0]["expected"] != "OK"]
    caught = [r for r in bad if r[1] != "OK"]
    false_alarm = [r for r in normal if r[1] != "OK"]
    exact = [r for r in rows if r[1] == r[0]["expected"]]
    wrong_hide = [r for r in rows if r[1] == "HIDDEN" and r[0]["expected"] != "HIDDEN"]

    out = [f"# 허위·광고 매물 필터링 검증 ({'규칙 + Gemini' if use_ai else '규칙만'})", "",
           f"직접 만든 예시 {len(rows)}건 기준 (정상 {len(normal)}건, 문제 {len(bad)}건). 실제 매물 성능이 아니에요.", "",
           "| 지표 | 결과 |", "|---|---|",
           f"| 문제 매물을 잡아낸 비율 | {len(caught)}/{len(bad)} |",
           f"| 정상 매물을 잘못 잡은 수 | {len(false_alarm)}/{len(normal)} |",
           f"| 숨기면 안 되는데 숨긴 수 | {len(wrong_hide)} |",
           f"| 판정(정상·확인 필요·숨김)까지 일치 | {len(exact)}/{len(rows)} |", ""]
    if failed:
        out += [f"⚠ AI 호출 실패로 제외: {', '.join(failed)}", ""]
    out += ["| 유형 | 판정 일치 |", "|---|---|"]
    for group in dict.fromkeys(c["group"] for c, _, _ in rows):
        g = [r for r in rows if r[0]["group"] == group]
        out.append(f"| {group} | {sum(r[1] == r[0]['expected'] for r in g)}/{len(g)} |")
    out += ["", "## 틀린 예시", ""]
    wrong = [r for r in rows if r[1] != r[0]["expected"]]
    for case, verdict, reasons in wrong:
        why = "; ".join(r.message for r in reasons) or case.get("note", "")
        out.append(f"- {case['id']} {case['listing']['title']}: 정답 {case['expected']}, 결과 {verdict} ({why})")
    if not wrong:
        out.append("없음")
    text = "\n".join(out) + "\n"
    print(text)
    (DIR / ("result_ai.md" if use_ai else "result_rules.md")).write_text(text, encoding="utf-8")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
