from pydantic_settings import BaseSettings
import os

class Settings(BaseSettings):
    groq_api_key: str = ""
    llm_model: str = "llama-3.3-70b-versatile"
    embedding_model: str = "local"
    vector_store: str = "chroma"
    chroma_persist_dir: str = "./data/chroma"
    upload_dir: str = "./data/uploads"
    allowed_extensions: str = "pdf,docx,txt,md,csv"
    max_file_size_mb: int = 50
    chunk_size: int = 512
    chunk_overlap: int = 64
    top_k_retrieval: int = 5
    max_tokens: int = 2048
    database_url: str = "sqlite+aiosqlite:///./data/nexus.db"
    app_env: str = "development"
    secret_key: str = "nexus-free-secret"

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def allowed_ext_list(self):
        return self.allowed_extensions.split(",")

settings = Settings()
os.makedirs(settings.upload_dir, exist_ok=True)
os.makedirs(settings.chroma_persist_dir, exist_ok=True)
os.makedirs("./data", exist_ok=True)
