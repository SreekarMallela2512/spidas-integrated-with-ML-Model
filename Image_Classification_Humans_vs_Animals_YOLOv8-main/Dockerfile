FROM python:3.9-slim

WORKDIR /app

# Prevent interactive prompts during apt installs
ENV DEBIAN_FRONTEND=noninteractive

# Install essential packages for OpenCV
RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy entire application source
COPY . .

EXPOSE 5000

# Run FastAPI server when container starts
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "5000"]