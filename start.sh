#!/bin/bash
# Move to the project directory
cd "$(dirname "$0")"

echo "=========================================================="
echo " Starting AI Patient Safety Monitoring System"
echo "=========================================================="

# Ensure macOS AVFoundation can prompt for camera auth
export OPENCV_AVFOUNDATION_SKIP_AUTH=0

# Activate virtual environment
if [ -d "venv" ]; then
    echo "Activating virtual environment..."
    source venv/bin/activate
else
    echo "ERROR: Virtual environment (venv) not found. Please install dependencies first."
    exit 1
fi

# Open Google Chrome automatically
echo "Launching Google Chrome..."
open -a "Google Chrome" http://localhost:8000

# Start server
echo "Starting FastAPI Backend Server..."
python3 backend/run.py
