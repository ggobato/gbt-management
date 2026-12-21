from pydantic import BaseModel, ConfigDict, Field

class LoginEntrada(BaseModel):
    model_config = ConfigDict(extra="forbid")

    login: str = Field(min_length=1, max_length=100)
    senha: str = Field(min_length=1, max_length=200)