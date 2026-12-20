# AI 서버(FastAPI) 실행용 Docker 이미지
#
# 만들기:  docker build -t daebangeo-ai .                      (ai 폴더에서)
# 실행:    docker run -d -p 8000:8000 --env-file .env --name daebangeo-ai daebangeo-ai
# 확인:    http://localhost:8000/health → {"status":"ok"}
#
# API 키(.env)는 이미지에 넣지 않아요. 실행할 때 --env-file 로 넣어요.

# 1. 파이썬 3.12가 깔린 가벼운 상자에서 시작
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /code

# 2. 패키지 설치 (requirements.txt가 그대로면 다음 빌드 때 이 단계는 재사용돼서 빨라요)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 3. 내 코드 넣기
COPY app ./app

# 4. 서버 켜기 (컨테이너 밖에서 접속할 수 있게 0.0.0.0)
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
