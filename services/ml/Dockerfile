# Model artifacts (*.joblib) are git-ignored, so the image regenerates them deterministically at build
# time (synthetic cohort + training, ~1-2 min). Same seed -> byte-identical model.
FROM python:3.11-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
ENV PYTHONIOENCODING=utf-8
RUN python -m synth && python -m models.train && python -m safety.train && rm -rf data
EXPOSE 8000
CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
