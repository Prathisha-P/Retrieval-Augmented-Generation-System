#!/bin/bash
GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
echo -e "${CYAN}⚡ NEXUS RAG — Complete Free Edition v3.0${NC}\n"

if grep -q "your_groq_api_key_here" backend/.env 2>/dev/null; then
  echo -e "${RED}❌ Add your FREE Groq key to backend/.env${NC}"
  echo "   1. Go to https://console.groq.com"
  echo "   2. Sign up free (no credit card)"
  echo "   3. Create API Key"
  echo "   4. Open backend/.env → replace 'your_groq_api_key_here'"
  exit 1
fi

command -v python3 &>/dev/null || { echo -e "${RED}❌ Python 3 not found${NC}"; exit 1; }
command -v node &>/dev/null    || { echo -e "${RED}❌ Node.js not found${NC}"; exit 1; }

echo -e "${CYAN}📦 Setting up backend...${NC}"
cd backend
python3 -m venv venv 2>/dev/null || true
source venv/bin/activate
pip install -r requirements.txt -q
mkdir -p data/uploads data/chroma
echo -e "${CYAN}🚀 Starting backend (port 8000)...${NC}"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
cd ..

echo -e "${CYAN}📦 Setting up frontend...${NC}"
cd frontend && npm install --silent
echo -e "${CYAN}🚀 Starting frontend (port 3000)...${NC}"
npm run dev &
FRONTEND_PID=$!
cd ..

echo -e "\n${GREEN}✅ NEXUS is running!${NC}"
echo -e "${CYAN}   App:      http://localhost:3000${NC}"
echo -e "${CYAN}   API Docs: http://localhost:8000/docs${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
