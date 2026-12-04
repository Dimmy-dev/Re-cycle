from fastapi import APIRouter, Depends, HTTPException, status
from pymysql.connections import Connection
from app.config.database import get_db

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def check_health(db: Connection = Depends(get_db)) -> dict:
    try:
        with db.cursor() as cursor:
            cursor.execute("SELECT 1 AS ok")
            result = cursor.fetchone()
        return {"status": "online", "database": "connected", "check": result["ok"]}
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Erro de conexão com o MySQL: {str(exc)}",
        )