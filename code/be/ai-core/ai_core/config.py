from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Cấu hình chung của một dịch vụ AI, nạp từ biến môi trường.

    Mỗi dịch vụ nhận CÙNG tên biến (`DATABASE_URL`, `QUEUE_NAME`...) nhưng giá
    trị khác nhau, do `docker-compose.yml` gán. Nhờ vậy mã nguồn của dịch vụ
    không cần biết mình là phân hệ nào — chỉ `compose` biết điều đó.
    """

    model_config = SettingsConfigDict(extra="ignore")

    # Tên dịch vụ, hiện trong log và ở điểm cuối /health
    service_name: str = "ai-service"

    # CSDL riêng của dịch vụ này (database-per-service)
    database_url: str

    rabbitmq_url: str

    log_level: str = "INFO"

    @property
    def asyncpg_dsn(self) -> str:
        """
        `asyncpg` không nhận lược đồ `postgresql+asyncpg://` hay tham số kiểu
        SQLAlchemy, nên chuẩn hóa về dạng `postgresql://` thuần.
        """
        return self.database_url.replace("postgresql+asyncpg://", "postgresql://")


def load_settings() -> Settings:
    """
    Nạp cấu hình, hỏng thì dừng NGAY lúc khởi động.

    Thiếu `DATABASE_URL` mà vẫn cho dịch vụ chạy thì lỗi chỉ lộ ra lúc có việc
    thật, giữa lúc demo. Dừng sớm ồn ào hơn nhưng rẻ hơn nhiều.
    """
    return Settings()  # type: ignore[call-arg]
