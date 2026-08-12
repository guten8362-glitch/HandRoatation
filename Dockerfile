# Production Dockerfile for Hospital AI Patient Safety Monitoring Service
FROM python:3.10-slim

WORKDIR /app

# Install system dependencies for OpenCV and MediaPipe
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python requirements
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source application
COPY config /app/config
COPY backend /app/backend
COPY frontend /app/frontend

EXPOSE 8000

ENV PYTHONPATH=/app/backend

CMD ["python", "backend/run.py"]
