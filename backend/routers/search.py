from fastapi import APIRouter, Query
from services.vector_store import vector_store
from services.web_search import web_search

router = APIRouter()

@router.get("/vector")
async def vector_search(q: str = Query(...), top_k: int = Query(5, le=20)):
    results = vector_store.search(q, top_k=top_k)
    return {"query": q, "results": results}

@router.get("/web")
async def web_search_endpoint(q: str = Query(...), max_results: int = Query(5, le=10)):
    results = web_search.search(q, max_results=max_results)
    return {"query": q, "results": results}

@router.get("/hybrid")
async def hybrid_search(q: str = Query(...), top_k: int = Query(5)):
    doc_results = vector_store.search(q, top_k=top_k)
    web_results = web_search.search(q, max_results=3) if web_search.should_search_web(q) else []
    return {"query": q, "doc_results": doc_results, "web_results": web_results}
