"""허위·광고 매물 필터링 1단계: 코드 규칙

AI 없이도 항상 같은 답이 나오는 검사예요. Gemini가 실패해도 이 결과는 그대로 써요.
HIDDEN(자동 숨김)은 여기서만 정해요. 확실하지 않으면 REVIEW(확인 필요)로 보내요.
"""
import re
from collections import Counter
from difflib import SequenceMatcher
from typing import List, Optional, Tuple

from app.listing_check.schemas import ListingCheckRequest, ListingInfo, Reason

# ---------- 기준값 (바꾸면 tests/evaluate.py로 다시 확인하기) ----------
SAME = 0.97  # 이 이상 비슷하고 숫자까지 같으면 "같은 글"
SIMILAR = 0.80  # 이 이상이면 "비슷한 글"
MIN_DUP_LEN = 20  # 설명이 이보다 짧으면 우연히 같을 수 있어서 비교하지 않음
REPEAT_COUNT = 3  # 비슷한 글이 이만큼 있으면 반복 광고
RENT_GAP = 3  # 월세 차이 허용 (만원)
DEPOSIT_GAP = 50  # 보증금 차이 허용 (만원)
MAX_TEXT = 1500  # 비교할 때 앞에서부터 이만큼만 봄

Finding = Tuple[str, Reason]  # ("REVIEW" | "HIDDEN", 이유)

_NEGATION = re.compile(r"^.{0,12}?((?<!문제 )(?<!문제)없|않|안\s*(받|해|돼|됩|써|쓰)|사절|금지|아니|아님|받지|요구하지|지\s*마)")


def _find(pattern: re.Pattern, text: str) -> Optional[re.Match]:
    """패턴을 찾되, 바로 뒤에 부정하는 말이 있으면 건너뛰어요 (예: "선입금 요구하지 않아요")."""
    for m in pattern.finditer(text):
        if not _NEGATION.match(text[m.end():]):
            return m
    return None


def _full_text(listing: ListingInfo) -> str:
    return "\n".join([listing.title, listing.description or "", *listing.tags])


# ---------- 1. 중복 매물 · 반복 글 ----------
def _normalize(text: Optional[str]) -> str:
    text = (text or "")[:MAX_TEXT].lower()
    # 시드 데이터에 공통으로 붙는 틀은 빼고 비교
    text = re.sub(r"관리비[^\n]*\n|좋았던 점\s*:|아쉬운 점\s*:", "", text)
    return re.sub(r"[\W_]+", "", text)


def _similarity(a: str, b: str) -> float:
    seq = SequenceMatcher(None, a, b, autojunk=False).ratio()
    # 문장 순서만 바꾼 글도 잡으려고 두 글자씩 잘라서도 비교
    x, y = (Counter(t[i:i + 2] for i in range(len(t) - 1)) for t in (a, b))
    total = sum(x.values()) + sum(y.values())
    return max(seq, 2 * sum((x & y).values()) / total if total else 0.0)


def check_duplicate(req: ListingCheckRequest) -> List[Finding]:
    mine = _normalize(req.listing.description)
    if len(mine) < MIN_DUP_LEN:
        return []
    same, similar = 0, 0
    for other in req.similarListings:
        if other.listingId == req.listingId:
            continue
        theirs = _normalize(other.description)
        if len(theirs) < MIN_DUP_LEN:
            continue
        score = _similarity(mine, theirs)
        if score >= SIMILAR:
            similar += 1
            # 숫자가 다르면(다른 호수·가격) 같은 글로 단정하지 않음
            if score >= SAME and re.findall(r"\d+", mine) == re.findall(r"\d+", theirs):
                same += 1
    if similar >= REPEAT_COUNT:
        verdict = "HIDDEN" if same else "REVIEW"
        return [(verdict, Reason(code="REPEATED_AD", message=f"거의 같은 글이 {similar}건 더 올라와 있어요"))]
    if same:
        return [("HIDDEN", Reason(code="DUPLICATE", message="이미 등록된 매물과 설명이 똑같아요"))]
    if similar:
        return [("REVIEW", Reason(code="DUPLICATE", message="이미 등록된 매물과 설명이 아주 비슷해요"))]
    return []


# ---------- 2. 외부 연락처 ----------
_PHONE = re.compile(r"(?<!\d)(?:[0oO]1[016789oO]|공일공)[\s.\-–)]*[\d공일이삼사오육칠팔구]{3,4}[\s.\-–]*[\d공일이삼사오육칠팔구]{4}(?!\d)")
_MESSENGER = re.compile(
    r"텔레그램|telegram|t\.me/"
    r"|(?:카톡|카카오톡|카카오|kakao(?:talk)?|라인|line)\s*(?:(?:아이디|id)\s*[:：]?|[:：])\s*[a-z][a-z0-9_.\-]{3,}"
    r"|(?:카톡|카카오톡)\s*(?=[a-z_.\-]*\d)[a-z][a-z0-9_.\-]{3,}", re.I)
_LINK = re.compile(r"(?:https?://|www\.)(?!open\.kakao\.com)\S+|\b(?:bit\.ly|me2\.do|han\.gl)/\S+", re.I)


def check_contact(text: str) -> List[Finding]:
    text = re.sub(r"https?://open\.kakao\.com\S*", " ", text)  # 오픈채팅은 앱의 정식 연락 방법
    for pattern, what in ((_PHONE, "전화번호"), (_MESSENGER, "메신저 아이디"), (_LINK, "외부 링크")):
        if _find(pattern, text):
            return [("REVIEW", Reason(code="EXTERNAL_CONTACT", message=f"글에 {what}가 적혀 있어요"))]
    return []


# ---------- 3. 광고 문구 · 선입금 유도 ----------
# "전세대출 가능", "코인세탁소"처럼 평범한 매물 글에도 나오는 말은 넣지 않아요.
_NOT_HOUSING = [re.compile(p) for p in (
    r"카지노|바카라|(?:사설|스포츠)\s*토토|토토\s*사이트",
    r"고수익|수익\s*보장|월\s*수익\s*\d",
    r"재택\s*(?:부업|알바)|부업\s*(?:모집|하실|문의)|알바\s*모집",
    r"당일\s*대출|급전|소액\s*대출|신용\s*불량",
    r"코인\s*(?:투자|리딩)|주식\s*리딩|리딩방",
)]
_BROKER = re.compile(r"매물\s*(?:다량|다수|대량)\s*보유|(?:공인중개사|중개\s*사무소|부동산)\s*입니다|(?:원룸|투룸|매물)\s*전문\s*(?:부동산|상담)|무료\s*상담|상담\s*환영")
_PREPAY = re.compile(r"선\s*입금|먼저\s*(?:입금|송금)|(?:계약금|예약금|가계약금|보증금)(?:을|를|만|부터)?\s*(?:먼저|미리)\s*(?:입금|송금|보내|넣)|(?:방|집)\s*(?:보기|보시기)\s*전에?\s*(?:입금|송금|계약금)")


def check_ad(text: str) -> List[Finding]:
    found: List[Finding] = []
    hits = sum(1 for p in _NOT_HOUSING if _find(p, text))
    if hits:
        found.append(("HIDDEN" if hits >= 2 else "REVIEW",
                      Reason(code="REPEATED_AD", message="방과 상관없는 광고 문구가 있어요")))
    elif _find(_BROKER, text):
        found.append(("REVIEW", Reason(code="REPEATED_AD", message="중개업소 광고처럼 보여요")))
    if _find(_PREPAY, text):
        found.append(("REVIEW", Reason(code="ETC", message="방을 보기 전에 돈을 먼저 보내라는 내용이 있어요")))
    return found


# ---------- 4. 정보 불일치 (글에 적힌 금액 ↔ 입력한 금액) ----------
_UNIT_AFTER = r"(?!\s*(?:\d|개월|월|일|년|주|인|명|호|층|평|%|배|까지|(?:만\s*)?원?\s*(?:할인|깎|지원)))"
_BEFORE = r"(?<!기존 )(?<!원래 )(?<!이전 )"
_RENT = re.compile(_BEFORE + r"월세[\s:：은는이가]{0,3}(?:(\d{2,3})\s*[~\-]\s*)?(\d[\d,]*)\s*(만)?\s*(원)?" + _UNIT_AFTER)
_DEPOSIT = re.compile(_BEFORE + r"보증금[\s:：은는이가]{0,3}(?:(\d+)\s*억\s*)?(?:(\d[\d,]*)\s*(천|만)?)?\s*(원)?" + _UNIT_AFTER)
_PAIR = re.compile(r"(?<![\d/.])(\d{2,5})\s*/\s*(\d{2,5})(?![\d/])")
_NO_DEPOSIT = re.compile(r"무보증|보증금\s*(?:이|은)?\s*(?:없|0\s*원)")


def _rents(text: str) -> List[int]:
    out = []
    for m in _RENT.finditer(text):
        if m[1]:  # "월세 40~45"는 앞뒤 금액을 모두 인정
            out.append(int(m[1]))
        n = int(m[2].replace(",", ""))
        if m[4] and not m[3]:  # "450,000원"
            n //= 10_000
        if n >= 10:  # "월세 2번 밀림" 같은 말은 금액이 아님
            out.append(n)
    return out


def _deposits(text: str) -> List[int]:
    out = []
    for m in _DEPOSIT.finditer(text):
        if not m[1] and not m[2]:
            continue
        n = int((m[2] or "0").replace(",", ""))
        if m[3] == "천":
            n *= 1000
        elif m[4] and not m[3] and not m[1]:  # "5,000,000원"
            n //= 10_000
        n += int(m[1] or 0) * 10_000
        if n >= 10:
            out.append(n)
    return out


def _far(mentioned: List[int], actual: int, gap: int) -> bool:
    """글에 나온 금액이 하나도 입력값과 맞지 않을 때만 True"""
    return bool(mentioned) and all(abs(n - actual) > gap for n in mentioned)


def check_mismatch(listing: ListingInfo) -> List[Finding]:
    text = "\n".join([listing.title, listing.description or ""])
    rent, deposit = listing.rent, listing.deposit

    def review(message: str) -> List[Finding]:
        return [("REVIEW", Reason(code="MISMATCH", message=message))]

    if rent is not None and rent >= 1000:
        return review("월세가 너무 커요. 만원 단위로 입력했는지 확인이 필요해요")
    # 룸메는 전체 월세와 1인 부담액을 같이 적는 일이 많아서 금액을 비교하지 않아요
    if listing.type == "ROOMMATE":
        return []
    if rent is not None and _far(_rents(text), rent, RENT_GAP):
        return review(f"글에 적힌 월세와 입력한 월세({rent}만원)가 달라요")
    if deposit is not None:
        if _far(_deposits(text), deposit, DEPOSIT_GAP):
            return review(f"글에 적힌 보증금과 입력한 보증금({deposit}만원)이 달라요")
        if deposit > 0 and _NO_DEPOSIT.search(text):
            return review(f"보증금이 없다고 적혀 있는데 {deposit}만원으로 입력돼 있어요")
    if rent is not None and deposit is not None:
        # "45/500"과 "500/45" 둘 다 씀. 날짜(7/10, 2026/12)는 제외
        pairs = [(min(a, b), max(a, b)) for a, b in
                 ((int(m[1]), int(m[2])) for m in _PAIR.finditer(text)) if max(a, b) >= 100
                 and not (2000 <= max(a, b) <= 2099 and min(a, b) <= 12)]
        if pairs and all(abs(r - rent) > RENT_GAP or abs(d - deposit) > DEPOSIT_GAP for r, d in pairs):
            return review("글에 적힌 보증금·월세와 입력한 금액이 달라요")
        if rent <= 5 and deposit < 1000:
            return review("월세와 보증금이 지나치게 낮아요")
    return []


# ---------- 5. 신고 ----------
_REPORT_TEXT = {"FAKE": "허위 매물", "COMPLETED": "이미 거래된 매물", "LINK_ERROR": "연락 링크 오류",
                "INAPPROPRIATE": "부적절한 내용", "ETC": "기타 문제"}


def check_reports(req: ListingCheckRequest) -> List[Finding]:
    """신고만으로는 숨기지 않아요 (몰아서 신고하는 장난을 막으려고)."""
    if req.trigger != "REPORTED" or not req.reports:
        return []
    reason, count = Counter(r.reason for r in req.reports).most_common(1)[0]
    return [("REVIEW", Reason(code="ETC", message=f"{_REPORT_TEXT[reason]} 신고가 {count}건 있어요"))]


# ---------- 합치기 ----------
def run_rules(req: ListingCheckRequest) -> Tuple[str, List[Reason]]:
    text = _full_text(req.listing)
    contact, ad = check_contact(text), check_ad(text)
    reports = check_reports(req)
    content = check_duplicate(req) + ad + contact + check_mismatch(req.listing)
    found = content + reports

    if not found:
        return "OK", []
    hidden = any(v == "HIDDEN" for v, _ in found)
    # 하나씩은 애매해도 겹치면 확실해지는 조합
    hidden = hidden or bool(contact and ad)  # 광고·선입금 유도 + 외부 연락처
    fake = sum(r.reason == "FAKE" for r in req.reports) if reports else 0
    hidden = hidden or (fake >= 2 and bool(content))  # 허위 신고 2건 이상 + 글에서도 문제 발견
    return ("HIDDEN" if hidden else "REVIEW"), [r for _, r in found]
