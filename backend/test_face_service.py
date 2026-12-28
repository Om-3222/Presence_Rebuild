
import sys
from pathlib import Path

from app.services.face_service import (
    extract_face_embedding,
    FaceRecognitionError,
)


if len(sys.argv) != 2:
    print("Usage: python test_face_service.py path/to/image.jpg")
    sys.exit(1)

image_path = Path(sys.argv[1])

if not image_path.is_file():
    print("Image file not found.")
    sys.exit(1)

try:
    image_bytes = image_path.read_bytes()

    embedding = extract_face_embedding(image_bytes)

    print("Face detected successfully!")
    print("Embedding dimensions:", len(embedding))
    print("First 5 values:", embedding[:5])

except FaceRecognitionError as error:
    print("Face recognition error:", error)

except Exception as error:
    print("Unexpected error:", error)
