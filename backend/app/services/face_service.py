
from functools import lru_cache

import cv2
import numpy as np
from insightface.app import FaceAnalysis


class FaceRecognitionError(Exception):
    """Raised when a face cannot be processed."""


# --------------------------------------------------
# 1. MODEL CONFIGURATION
# --------------------------------------------------

def _build_face_model(
    det_size: tuple[int, int],
    det_thresh: float,
) -> FaceAnalysis:
    model = FaceAnalysis(
        name="buffalo_l",
        providers=["CPUExecutionProvider"],
        allowed_modules=["detection", "recognition"],
    )

    model.prepare(
        ctx_id=-1,
        det_size=det_size,
        det_thresh=det_thresh,
    )

    return model


@lru_cache(maxsize=1)
def get_login_model() -> FaceAnalysis:
    """Smaller detector for student registration and login."""
    return _build_face_model(
        det_size=(640, 640),
        det_thresh=0.35,
    )


@lru_cache(maxsize=1)
def get_class_model() -> FaceAnalysis:
    """Larger detector for classroom attendance."""
    return _build_face_model(
        det_size=(1280, 1280),
        det_thresh=0.5,
    )


# --------------------------------------------------
# 2. IMAGE PREPROCESSING
# --------------------------------------------------

def _decode_image(image_bytes: bytes) -> np.ndarray:
    image_array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        raise FaceRecognitionError("Invalid image file.")

    return image


def _enhance_image(image: np.ndarray) -> np.ndarray:
    """Improve uneven lighting using CLAHE."""
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)

    l_channel, a_channel, b_channel = cv2.split(lab)

    l_channel = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8),
    ).apply(l_channel)

    enhanced = cv2.merge(
        (l_channel, a_channel, b_channel)
    )

    return cv2.cvtColor(
        enhanced,
        cv2.COLOR_LAB2BGR,
    )


def _pad_image(
    image: np.ndarray,
    ratio: float = 0.4,
) -> np.ndarray:
    """Add a border around the image."""
    height, width = image.shape[:2]

    pad_height = int(height * ratio)
    pad_width = int(width * ratio)

    return cv2.copyMakeBorder(
        image,
        pad_height,
        pad_height,
        pad_width,
        pad_width,
        cv2.BORDER_CONSTANT,
        value=(0, 0, 0),
    )


def _face_area(face) -> float:
    x1, y1, x2, y2 = face.bbox
    return float((x2 - x1) * (y2 - y1))


# --------------------------------------------------
# 3. REGISTRATION AND LOGIN
# --------------------------------------------------


def extract_face_embedding(image_bytes: bytes) -> list[float]:
    """
    Extract the embedding of the largest face in a selfie.

    If multiple faces are detected, the largest face is selected.
    Login and registration both use this function.
    """
    image = _decode_image(image_bytes)

    model = get_login_model()

    # Try the original, enhanced, padded, and enhanced+padded images.
    image_variants = [
        image,
        _enhance_image(image),
        _pad_image(image),
        _pad_image(_enhance_image(image)),
    ]

    for variant in image_variants:
        faces = model.get(variant)

        if not faces:
            continue

        # Calculate bounding-box area and sort largest face first.
        faces = sorted(
            faces,
            key=lambda face: (
                (face.bbox[2] - face.bbox[0])
                * (face.bbox[3] - face.bbox[1])
            ),
            reverse=True,
        )

        # Select only the largest face.
        largest_face = faces[0]

        return largest_face.normed_embedding.astype(float).tolist()

    raise FaceRecognitionError("No face detected in the image.")


# --------------------------------------------------
# 4. CLASSROOM ATTENDANCE
# --------------------------------------------------

def extract_multiple_face_embeddings(
    image_bytes: bytes,
) -> list[list[float]]:
    """
    Detect all faces in a classroom photo.

    Uses the larger detection model and processes
    the original image in one pass.
    """

    model = get_class_model()
    image = _decode_image(image_bytes)

    faces = model.get(image)

    if len(faces) == 0:
        raise FaceRecognitionError(
            "No faces detected in the classroom image."
        )

    embeddings = []

    for face in faces:
        embedding = face.normed_embedding
        embeddings.append(
            embedding.astype(float).tolist()
        )

    return embeddings


# --------------------------------------------------
# 5. EMBEDDING COMPARISON
# --------------------------------------------------

def compare_embeddings(
    embedding1: list[float],
    embedding2: list[float],
) -> float:

    vector1 = np.asarray(
        embedding1,
        dtype=np.float32,
    )

    vector2 = np.asarray(
        embedding2,
        dtype=np.float32,
    )

    if vector1.shape != vector2.shape:
        raise FaceRecognitionError(
            "Embedding dimensions do not match."
        )

    if not np.all(np.isfinite(vector1)) or not np.all(
        np.isfinite(vector2)
    ):
        raise FaceRecognitionError(
            "Invalid face embedding values."
        )

    norm1 = np.linalg.norm(vector1)
    norm2 = np.linalg.norm(vector2)

    if norm1 == 0 or norm2 == 0:
        raise FaceRecognitionError(
            "Invalid face embedding."
        )

    similarity = np.dot(
        vector1,
        vector2,
    ) / (norm1 * norm2)

    return float(similarity)


# --------------------------------------------------
# 6. FIND BEST STUDENT MATCH
# --------------------------------------------------

def find_best_student_match(
    login_embedding: list[float],
    students: list[dict],
) -> dict | None:

    best_match = None
    highest_similarity = -1.0

    for student in students:
        stored_embedding = student.get("face_embedding")

        if not stored_embedding:
            continue

        try:
            similarity = compare_embeddings(
                login_embedding,
                stored_embedding,
            )

        except (FaceRecognitionError, TypeError, ValueError):
            continue

        if similarity > highest_similarity:
            highest_similarity = similarity

            best_match = {
                "student_id": student["student_id"],
                "name": student["name"],
                "similarity": similarity,
            }

    return best_match
