"""
Document Processing Service
Handles PDF, DOCX, TXT, CSV ingestion and chunking
"""

import os
import hashlib
from typing import List, Dict, Any
from dataclasses import dataclass


@dataclass
class DocumentChunk:
    chunk_id: str
    doc_id: str
    filename: str
    content: str
    chunk_index: int
    page_number: int
    metadata: Dict[str, Any]


class DocumentProcessor:
    def __init__(self, chunk_size: int = 512, chunk_overlap: int = 64):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def process_file(self, file_path: str, filename: str) -> List[DocumentChunk]:
        ext = filename.lower().split(".")[-1]
        if ext == "pdf":
            return self._process_pdf(file_path, filename)
        elif ext == "docx":
            return self._process_docx(file_path, filename)
        elif ext in ("txt", "md"):
            return self._process_text(file_path, filename)
        elif ext == "csv":
            return self._process_csv(file_path, filename)
        else:
            raise ValueError(f"Unsupported file type: .{ext}")

    def _process_pdf(self, file_path: str, filename: str) -> List[DocumentChunk]:
        try:
            import fitz
            doc = fitz.open(file_path)
            chunks = []
            doc_id = self._make_doc_id(filename)
            for page_num, page in enumerate(doc):
                text = page.get_text()
                if not text.strip():
                    continue
                for i, chunk_text in enumerate(self._split_text(text)):
                    if chunk_text.strip():
                        chunks.append(DocumentChunk(
                            chunk_id=f"{doc_id}_p{page_num}_c{i}",
                            doc_id=doc_id,
                            filename=filename,
                            content=chunk_text.strip(),
                            chunk_index=len(chunks),
                            page_number=page_num + 1,
                            metadata={"source": filename, "page": page_num + 1, "type": "pdf", "doc_id": doc_id}
                        ))
            doc.close()
            return chunks
        except Exception as e:
            print(f"PDF error: {e}")
            return self._process_text(file_path, filename)

    def _process_docx(self, file_path: str, filename: str) -> List[DocumentChunk]:
        try:
            from docx import Document
            doc = Document(file_path)
            text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
            return self._make_chunks(text, filename, "docx")
        except Exception as e:
            print(f"DOCX error: {e}")
            return []

    def _process_text(self, file_path: str, filename: str) -> List[DocumentChunk]:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
            return self._make_chunks(text, filename, "txt")
        except Exception as e:
            print(f"Text error: {e}")
            return []

    def _process_csv(self, file_path: str, filename: str) -> List[DocumentChunk]:
        try:
            import pandas as pd
            df = pd.read_csv(file_path)
            text = df.to_string(index=False)
            return self._make_chunks(text, filename, "csv")
        except Exception as e:
            return self._process_text(file_path, filename)

    def _make_chunks(self, text: str, filename: str, file_type: str) -> List[DocumentChunk]:
        doc_id = self._make_doc_id(filename)
        return [
            DocumentChunk(
                chunk_id=f"{doc_id}_c{i}",
                doc_id=doc_id,
                filename=filename,
                content=c.strip(),
                chunk_index=i,
                page_number=1,
                metadata={"source": filename, "type": file_type, "doc_id": doc_id}
            )
            for i, c in enumerate(self._split_text(text)) if c.strip()
        ]

    def _split_text(self, text: str) -> List[str]:
        words = text.split()
        chunks, start = [], 0
        while start < len(words):
            chunks.append(" ".join(words[start:start + self.chunk_size]))
            start += self.chunk_size - self.chunk_overlap
        return chunks

    def _make_doc_id(self, filename: str) -> str:
        return hashlib.md5(filename.encode()).hexdigest()[:12]
