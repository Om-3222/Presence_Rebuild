from pydantic import BaseModel, Field, field_validator


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    subject_code: str = Field(min_length=1, max_length=30)
    section: str = Field(default="N/A", max_length=30)

    @field_validator("name", "subject_code", "section")
    @classmethod
    def strip_values(cls, value):
        return value.strip()

    @field_validator("subject_code")
    @classmethod
    def uppercase_code(cls, value):
        return value.upper()