from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from services.rag_chain import rag_chain
import httpx

router = APIRouter()

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]

class ChatResponse(BaseModel):
    answer: str
    docs_used: int
    web_searched: bool
    input_tokens: int
    output_tokens: int

@router.post("/", response_model=ChatResponse)
async def chat(req: ChatRequest):
    try:
        messages = [m.dict() for m in req.messages]
        query = messages[-1]["content"]
        result = rag_chain.chat(messages, query)

        # Auto-track every question with ML scores
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    "http://localhost:8000/api/predictions/track",
                    json={
                        "question": query,
                        "answer": result["answer"],
                        "docs_used": result["context"]["docs_used"],
                        "web_searched": result["context"]["web_searched"],
                    },
                    timeout=3.0
                )
        except Exception:
            pass

        return ChatResponse(
            answer=result["answer"],
            docs_used=result["context"]["docs_used"],
            web_searched=result["context"]["web_searched"],
            input_tokens=result["usage"]["input_tokens"],
            output_tokens=result["usage"]["output_tokens"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
