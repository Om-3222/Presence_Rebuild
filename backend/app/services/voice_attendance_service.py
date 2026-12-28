
import numpy as np

from app.services.voice_service import extract_segment_embeddings


# Initial testing values only.
# These must be calibrated using real enrolled and non-enrolled voice samples.
VOICE_MATCH_THRESHOLD = 0.65
VOICE_MATCH_MARGIN = 0.05


def cosine_similarity(first, second) -> float:
    first = np.asarray(first, dtype=np.float32)
    second = np.asarray(second, dtype=np.float32)

    if first.shape != second.shape:
        return -1.0

    if not np.all(np.isfinite(first)) or not np.all(np.isfinite(second)):
        return -1.0

    first_norm = np.linalg.norm(first)
    second_norm = np.linalg.norm(second)

    if first_norm == 0 or second_norm == 0:
        return -1.0

    return float(
        np.dot(first, second) / (first_norm * second_norm)
    )


def generate_voice_attendance_preview(
    audio_bytes: bytes,
    enrolled_students: list[dict],
    match_threshold: float = VOICE_MATCH_THRESHOLD,
) -> dict:

    segments = extract_segment_embeddings(audio_bytes)

    student_scores = {
        student["student_id"]: {
            "student_id": student["student_id"],
            "name": student["name"],
            "matched_segments": 0,
            "best_similarity": None,
        }
        for student in enrolled_students
    }

    students_with_voice = [
        student for student in enrolled_students
        if student.get("voice_embedding")
    ]

    for segment_embedding in segments:

        candidates = []

        for student in students_with_voice:
            similarity = cosine_similarity(
                segment_embedding,
                student["voice_embedding"],
            )

            if similarity >= match_threshold:
                candidates.append({
                    "student_id": student["student_id"],
                    "similarity": similarity,
                })

        candidates.sort(
            key=lambda item: item["similarity"],
            reverse=True,
        )

        if not candidates:
            continue

        # Ignore uncertain matches when the two best candidates
        # have very similar scores.
        if (
            len(candidates) > 1
            and candidates[0]["similarity"]
            - candidates[1]["similarity"] < VOICE_MATCH_MARGIN
        ):
            continue

        best_match = candidates[0]
        student_id = best_match["student_id"]

        student_scores[student_id]["matched_segments"] += 1

        previous_score = student_scores[student_id]["best_similarity"]

        if (
            previous_score is None
            or best_match["similarity"] > previous_score
        ):
            student_scores[student_id]["best_similarity"] = (
                best_match["similarity"]
            )

    attendance = []

    for student in enrolled_students:
        result = student_scores[student["student_id"]]

        attendance.append({
            "student_id": result["student_id"],
            "name": result["name"],
            "is_present": result["matched_segments"] > 0,
            "matched_segments": result["matched_segments"],
            "similarity": (
                round(result["best_similarity"], 4)
                if result["best_similarity"] is not None
                else None
            ),
        })

    return {
        "total_segments": len(segments),
        "attendance": attendance,
    }
