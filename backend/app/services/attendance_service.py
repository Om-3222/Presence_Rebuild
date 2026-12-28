
from app.services.face_service import (
    FaceRecognitionError,
    extract_multiple_face_embeddings,
    compare_embeddings,
)


def generate_attendance_preview(
    image_files: list[bytes],
    enrolled_students: list[dict],
    match_threshold: float = 0.50,
) -> dict:
    """
    Generate an attendance preview from classroom photos.

    Each student can be matched only once.
    Each detected face can be assigned to only one student.
    No attendance records are saved here.
    """

    detected_faces = []

    # --------------------------------------------------
    # 1. Detect faces in every classroom photo
    # --------------------------------------------------

    for photo_index, image_bytes in enumerate(image_files):
        try:
            embeddings = extract_multiple_face_embeddings(image_bytes)

        except FaceRecognitionError as error:
            # A photo with no detectable faces should not stop
            # processing the remaining photos.
            if "No face detected" in str(error):
                continue

            raise

        for face_index, embedding in enumerate(embeddings):
            detected_faces.append({
                "face_id": len(detected_faces),
                "photo_index": photo_index,
                "face_index": face_index,
                "embedding": embedding,
            })

    # --------------------------------------------------
    # 2. Compare every detected face with enrolled students
    # --------------------------------------------------

    candidate_matches = []

    for face in detected_faces:
        for student in enrolled_students:
            student_embedding = student.get("face_embedding")

            if not student_embedding:
                continue

            try:
                similarity = compare_embeddings(
                    face["embedding"],
                    student_embedding,
                )
            except (ValueError, TypeError):
                # Skip invalid stored embeddings.
                continue

            if similarity >= match_threshold:
                candidate_matches.append({
                    "face_id": face["face_id"],
                    "student_id": student["student_id"],
                    "similarity": similarity,
                })

    # --------------------------------------------------
    # 3. Assign matches globally, highest similarity first
    # --------------------------------------------------

    candidate_matches.sort(
        key=lambda match: match["similarity"],
        reverse=True,
    )

    matched_face_ids = set()
    matched_student_ids = set()
    confirmed_matches = []

    for candidate in candidate_matches:
        face_id = candidate["face_id"]
        student_id = candidate["student_id"]

        # A face and a student can each be assigned only once.
        if face_id in matched_face_ids:
            continue

        if student_id in matched_student_ids:
            continue

        matched_face_ids.add(face_id)
        matched_student_ids.add(student_id)

        confirmed_matches.append(candidate)

    # --------------------------------------------------
    # 4. Build the student attendance preview
    # --------------------------------------------------

    student_lookup = {
        student["student_id"]: student
        for student in enrolled_students
    }

    match_lookup = {
        match["student_id"]: match
        for match in confirmed_matches
    }

    attendance = []

    for student in enrolled_students:
        student_id = student["student_id"]
        match = match_lookup.get(student_id)

        attendance.append({
            "student_id": student_id,
            "name": student["name"],
            "is_present": match is not None,
            "similarity": (
                round(match["similarity"], 4)
                if match else None
            ),
        })

    # --------------------------------------------------
    # 5. Identify faces that were not matched
    # --------------------------------------------------

    unmatched_faces = []

    for face in detected_faces:
        if face["face_id"] not in matched_face_ids:
            unmatched_faces.append({
                "face_id": face["face_id"],
                "photo_index": face["photo_index"],
                "face_index": face["face_index"],
            })

    # --------------------------------------------------
    # 6. Return preview (no database writes)
    # --------------------------------------------------

    return {
        "total_photos": len(image_files),
        "total_faces_detected": len(detected_faces),
        "total_matched_students": len(confirmed_matches),
        "total_unmatched_faces": len(unmatched_faces),
        "attendance": attendance,
        "unmatched_faces": unmatched_faces,
    }
