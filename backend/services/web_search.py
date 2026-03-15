"""
Web Search Service — 100% FREE
Uses DuckDuckGo — no API key, no cost, no limits
"""

from typing import List, Dict


class WebSearchService:

    def search(self, query: str, max_results: int = 5) -> List[Dict]:
        try:
            from duckduckgo_search import DDGS
            results = []
            with DDGS() as ddgs:
                for r in ddgs.text(query, max_results=max_results):
                    results.append({
                        "title": r.get("title", ""),
                        "content": r.get("body", ""),
                        "url": r.get("href", ""),
                        "score": 0.85
                    })
            return results if results else self._no_results(query)
        except Exception as e:
            print(f"DuckDuckGo error: {e}")
            return self._no_results(query)

    def _no_results(self, query: str) -> List[Dict]:
        return [{
            "title": "Search temporarily unavailable",
            "content": f"Could not fetch live results for: {query}. Try again shortly.",
            "url": "",
            "score": 0.0
        }]

    def should_search_web(self, query: str) -> bool:
        triggers = [
            "latest", "recent", "current", "today", "now",
            "2024", "2025", "2026", "news", "update", "new",
            "price", "weather", "breaking", "live", "just",
            "what happened", "right now", "this week", "this month"
        ]
        return any(t in query.lower() for t in triggers)


web_search = WebSearchService()
