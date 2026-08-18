from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_connection
from init_db import init_db, enroll_student_modules
from pathlib import Path
import os

init_db()

app = Flask(__name__)
CORS(app)


def compute_grade(marks):
    if marks >= 90:
        return "A+"
    elif marks >= 80:
        return "A"
    elif marks >= 70:
        return "B+"
    elif marks >= 60:
        return "B"
    elif marks >= 50:
        return "C"
    elif marks >= 40:
        return "D"
    else:
        return "F"


# ==================== AUTH ====================

@app.route("/login/admin", methods=["POST"])
def login_admin():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")
    if email == "admin@ismt.edu.np" and password == "admin":
        return jsonify({"message": "Admin login successful", "role": "admin"})
    return jsonify({"error": "Invalid credentials"}), 401


@app.route("/login/student", methods=["POST"])
def login_student():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id, name, email, password FROM students WHERE email = %s", (email,))
    student = cur.fetchone()
    cur.close()
    conn.close()
    if student and check_password_hash(student["password"], password):
        return jsonify({"message": "Student login successful", "role": "student", "student": {"id": student["id"], "name": student["name"], "email": student["email"]}})
    return jsonify({"error": "Invalid credentials"}), 401


@app.route("/login/teacher", methods=["POST"])
def login_teacher():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id, name, email, password FROM teachers WHERE email = %s", (email,))
    teacher = cur.fetchone()
    cur.close()
    conn.close()
    if teacher and check_password_hash(teacher["password"], password):
        return jsonify({"message": "Teacher login successful", "role": "teacher", "teacher": {"id": teacher["id"], "name": teacher["name"], "email": teacher["email"]}})
    return jsonify({"error": "Invalid credentials"}), 401


# ==================== STUDENTS CRUD ====================

@app.route("/students", methods=["GET"])
def get_students():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """SELECT s.id, s.name, s.course, s.email,
                  COUNT(DISTINCT r.id) AS result_count,
                  COUNT(DISTINCT sm.id) AS module_count
           FROM students s
           LEFT JOIN results r ON r.student_id = s.id
           LEFT JOIN student_modules sm ON sm.student_id = s.id
           GROUP BY s.id
           ORDER BY s.id"""
    )
    students = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(students)


@app.route("/students/<int:sid>", methods=["GET"])
def get_student(sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT id, name, course, email FROM students WHERE id = %s", (sid,))
    student = cur.fetchone()
    cur.close()
    conn.close()
    if student:
        return jsonify(dict(student))
    return jsonify({"error": "Student not found"}), 404


@app.route("/students", methods=["POST"])
def add_student():
    data = request.get_json()
    name = data.get("name")
    course = data.get("course")
    email = data.get("email")
    password = data.get("password", "ismt123")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO students (name, course, email, password) VALUES (%s, %s, %s, %s) RETURNING *",
        (name, course, email, generate_password_hash(password or "ismt123")),
    )
    student = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    enroll_student_modules(get_connection(), student["id"], student["course"])
    student.pop("password", None)
    return jsonify(student), 201


@app.route("/students/<int:sid>", methods=["PUT"])
def update_student(sid):
    data = request.get_json()
    name = data.get("name")
    course = data.get("course")
    email = data.get("email")
    password = data.get("password")
    conn = get_connection()
    cur = conn.cursor()
    if password:
        cur.execute(
            "UPDATE students SET name = %s, course = %s, email = %s, password = %s WHERE id = %s RETURNING *",
            (name, course, email, generate_password_hash(password), sid),
        )
    else:
        cur.execute(
            "UPDATE students SET name = %s, course = %s, email = %s WHERE id = %s RETURNING *",
            (name, course, email, sid),
        )
    student = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if student:
        student.pop("password", None)
        return jsonify(dict(student))
    return jsonify({"error": "Student not found"}), 404


@app.route("/students/<int:sid>", methods=["DELETE"])
def delete_student(sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM reviews WHERE student_id = %s", (sid,))
    cur.execute("DELETE FROM results WHERE student_id = %s", (sid,))
    cur.execute("DELETE FROM teacher_student WHERE student_id = %s", (sid,))
    cur.execute("DELETE FROM students WHERE id = %s RETURNING id", (sid,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Student deleted"})
    return jsonify({"error": "Student not found"}), 404


# ==================== TEACHERS CRUD ====================

@app.route("/teachers", methods=["GET"])
def get_teachers():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """SELECT t.id, t.name, t.email, t.department, t.phone,
                  COUNT(DISTINCT ts.student_id) AS student_count,
                  COUNT(DISTINCT tm.id) AS module_count
           FROM teachers t
           LEFT JOIN teacher_student ts ON ts.teacher_id = t.id
           LEFT JOIN teacher_modules tm ON tm.teacher_id = t.id
           GROUP BY t.id
           ORDER BY t.id"""
    )
    teachers = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(teachers)


@app.route("/teachers", methods=["POST"])
def add_teacher():
    data = request.get_json()
    name = data.get("name")
    email = data.get("email")
    password = data.get("password", "ismt123")
    department = data.get("department")
    phone = data.get("phone")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO teachers (name, email, password, department, phone) VALUES (%s, %s, %s, %s, %s) RETURNING *",
        (name, email, generate_password_hash(password or "ismt123"), department, phone),
    )
    teacher = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    teacher.pop("password", None)
    return jsonify(teacher), 201


@app.route("/teachers/<int:tid>", methods=["PUT"])
def update_teacher(tid):
    data = request.get_json()
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    department = data.get("department")
    phone = data.get("phone")
    conn = get_connection()
    cur = conn.cursor()
    if password:
        cur.execute(
            "UPDATE teachers SET name = %s, email = %s, password = %s, department = %s, phone = %s WHERE id = %s RETURNING *",
            (name, email, generate_password_hash(password), department, phone, tid),
        )
    else:
        cur.execute(
            "UPDATE teachers SET name = %s, email = %s, department = %s, phone = %s WHERE id = %s RETURNING *",
            (name, email, department, phone, tid),
        )
    teacher = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if teacher:
        teacher.pop("password", None)
        return jsonify(dict(teacher))
    return jsonify({"error": "Teacher not found"}), 404


@app.route("/teachers/<int:tid>", methods=["DELETE"])
def delete_teacher(tid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM reviews WHERE teacher_id = %s", (tid,))
    cur.execute("DELETE FROM teacher_student WHERE teacher_id = %s", (tid,))
    cur.execute("DELETE FROM teachers WHERE id = %s RETURNING id", (tid,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Teacher deleted"})
    return jsonify({"error": "Teacher not found"}), 404


# ==================== TEACHER-STUDENT ASSIGNMENTS ====================

@app.route("/teachers/<int:tid>/students", methods=["GET"])
def get_teacher_students(tid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT s.id, s.name, s.course, s.email FROM students s JOIN teacher_student ts ON s.id = ts.student_id WHERE ts.teacher_id = %s ORDER BY s.id",
        (tid,),
    )
    students = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(students)


@app.route("/teachers/<int:tid>/students/<int:sid>", methods=["POST"])
def assign_student(tid, sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO teacher_student (teacher_id, student_id) VALUES (%s, %s) ON CONFLICT DO NOTHING RETURNING *",
        (tid, sid),
    )
    assignment = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if assignment:
        return jsonify({"message": "Student assigned to teacher", "assignment": dict(assignment)}), 201
    return jsonify({"message": "Assignment already exists"}), 200


@app.route("/teachers/<int:tid>/students/<int:sid>", methods=["DELETE"])
def unassign_student(tid, sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "DELETE FROM teacher_student WHERE teacher_id = %s AND student_id = %s RETURNING *",
        (tid, sid),
    )
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Student unassigned from teacher"})
    return jsonify({"error": "Assignment not found"}), 404


# ==================== COURSES & MODULES (subjects) ====================

@app.route("/modules", methods=["GET"])
def list_modules():
    course = request.args.get("course")
    conn = get_connection()
    cur = conn.cursor()
    if course:
        cur.execute(
            "SELECT * FROM modules WHERE course = %s ORDER BY semester, module", (course,)
        )
    else:
        cur.execute("SELECT * FROM modules ORDER BY course, semester, module")
    rows = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(rows)


@app.route("/courses", methods=["GET"])
def list_courses():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT DISTINCT course FROM modules ORDER BY course")
    courses = [r["course"] for r in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(courses)


@app.route("/modules/summary", methods=["GET"])
def module_summary():
    course = request.args.get("course")
    conn = get_connection()
    cur = conn.cursor()
    sql = """
        SELECT m.id, m.course, m.semester, m.module,
               COALESCE((SELECT string_agg(t.name, ', ' ORDER BY t.name)
                         FROM teacher_modules tm JOIN teachers t ON t.id = tm.teacher_id
                         WHERE tm.module_id = m.id), '') AS teachers,
               (SELECT count(*) FROM student_modules sm WHERE sm.module_id = m.id) AS enrolled
        FROM modules m"""
    params = ()
    if course:
        sql += " WHERE m.course = %s"
        params = (course,)
    sql += " ORDER BY m.course, m.semester, m.module"
    cur.execute(sql, params)
    rows = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(rows)


# ---- teacher -> modules (which subjects a teacher teaches) ----

@app.route("/teachers/<int:tid>/modules", methods=["GET"])
def get_teacher_modules(tid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """SELECT m.id, m.course, m.semester, m.module
           FROM teacher_modules tm JOIN modules m ON m.id = tm.module_id
           WHERE tm.teacher_id = %s ORDER BY m.id""",
        (tid,),
    )
    rows = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(rows)


@app.route("/teachers/<int:tid>/modules", methods=["POST"])
def add_teacher_module(tid):
    module_id = request.get_json().get("module_id")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO teacher_modules (teacher_id, module_id) VALUES (%s, %s) "
        "ON CONFLICT DO NOTHING RETURNING *",
        (tid, module_id),
    )
    added = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"added": bool(added), "module_id": module_id}), (201 if added else 200)


@app.route("/teachers/<int:tid>/modules/<int:mid>", methods=["DELETE"])
def remove_teacher_module(tid, mid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "DELETE FROM teacher_modules WHERE teacher_id = %s AND module_id = %s RETURNING id",
        (tid, mid),
    )
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"message": "Removed" if deleted else "Not found"}), (200 if deleted else 404)


# = student -> modules (which subjects a student is enrolled in) =

@app.route("/students/<int:sid>/modules", methods=["GET"])
def get_student_modules(sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """SELECT m.id, m.course, m.semester, m.module
           FROM student_modules sm JOIN modules m ON m.id = sm.module_id
           WHERE sm.student_id = %s ORDER BY m.id""",
        (sid,),
    )
    rows = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    for row in rows:
        row["result"] = None
    # merge marks for a matching result record
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT subject, semester, marks, grade FROM results WHERE student_id = %s", (sid,)
    )
    results = [dict(r) for r in cur.fetchall()]
    cur.close()
    conn.close()
    for r in rows:
        hit = next(
            (x for x in results if x["subject"].lower() == r["module"].lower()
             and (x["semester"] or "") == (r["semester"] or "")), None)
        r["result"] = hit
    return jsonify(rows)


@app.route("/students/<int:sid>/modules", methods=["POST"])
def add_student_module(sid):
    module_id = request.get_json().get("module_id")
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO student_modules (student_id, module_id) VALUES (%s, %s) "
        "ON CONFLICT DO NOTHING RETURNING *",
        (sid, module_id),
    )
    added = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"added": bool(added)}), (201 if added else 200)


@app.route("/students/<int:sid>/modules/<int:mid>", methods=["DELETE"])
def remove_student_module(sid, mid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "DELETE FROM student_modules WHERE student_id = %s AND module_id = %s RETURNING id",
        (sid, mid),
    )
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"message": "Removed" if deleted else "Not found"}), (200 if deleted else 404)


# ==================== RESULTS CRUD ====================

@app.route("/students/<int:sid>/results", methods=["GET"])
def get_student_results(sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM results WHERE student_id = %s ORDER BY id", (sid,))
    results = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    for r in results:
        r["grade"] = compute_grade(r.get("marks", 0))
    return jsonify(results)


@app.route("/students/<int:sid>/results", methods=["POST"])
def add_result(sid):
    data = request.get_json()
    subject = data.get("subject")
    marks = data.get("marks")
    semester = data.get("semester")
    grade = compute_grade(marks)
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO results (student_id, subject, marks, grade, semester) VALUES (%s, %s, %s, %s, %s) RETURNING *",
        (sid, subject, marks, grade, semester),
    )
    result = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    return jsonify(result), 201


@app.route("/results/<int:rid>", methods=["PUT"])
def update_result(rid):
    data = request.get_json()
    subject = data.get("subject")
    marks = data.get("marks")
    semester = data.get("semester")
    grade = compute_grade(marks)
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE results SET subject = %s, marks = %s, grade = %s, semester = %s WHERE id = %s RETURNING *",
        (subject, marks, grade, semester, rid),
    )
    result = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if result:
        return jsonify(dict(result))
    return jsonify({"error": "Result not found"}), 404


@app.route("/results/<int:rid>", methods=["DELETE"])
def delete_result(rid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM results WHERE id = %s RETURNING id", (rid,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Result deleted"})
    return jsonify({"error": "Result not found"}), 404


# ==================== REVIEWS ====================

@app.route("/students/<int:sid>/reviews", methods=["GET"])
def get_student_reviews(sid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT r.*, t.name as teacher_name FROM reviews r JOIN teachers t ON r.teacher_id = t.id WHERE r.student_id = %s ORDER BY r.id",
        (sid,),
    )
    reviews = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(reviews)


@app.route("/students/<int:sid>/reviews", methods=["POST"])
def add_review(sid):
    data = request.get_json()
    teacher_id = data.get("teacher_id")
    subject = data.get("subject")
    comment = data.get("comment")
    rating = data.get("rating")
    if rating is not None and (rating < 1 or rating > 5):
        return jsonify({"error": "Rating must be between 1 and 5"}), 400
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO reviews (student_id, teacher_id, subject, comment, rating) VALUES (%s, %s, %s, %s, %s) RETURNING *",
        (sid, teacher_id, subject, comment, rating),
    )
    review = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    return jsonify(review), 201


@app.route("/reviews/<int:rid>", methods=["PUT"])
def update_review(rid):
    data = request.get_json()
    teacher_id = data.get("teacher_id")
    subject = data.get("subject")
    comment = data.get("comment")
    rating = data.get("rating")
    if rating is not None and (rating < 1 or rating > 5):
        return jsonify({"error": "Rating must be between 1 and 5"}), 400
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "UPDATE reviews SET teacher_id = %s, subject = %s, comment = %s, rating = %s WHERE id = %s RETURNING *",
        (teacher_id, subject, comment, rating, rid),
    )
    review = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if review:
        return jsonify(dict(review))
    return jsonify({"error": "Review not found"}), 404


@app.route("/reviews/<int:rid>", methods=["DELETE"])
def delete_review(rid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM reviews WHERE id = %s RETURNING id", (rid,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Review deleted"})
    return jsonify({"error": "Review not found"}), 404


@app.route("/teachers/<int:tid>/reviews", methods=["GET"])
def get_teacher_reviews(tid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "SELECT r.*, s.name as student_name FROM reviews r JOIN students s ON r.student_id = s.id WHERE r.teacher_id = %s ORDER BY r.id",
        (tid,),
    )
    reviews = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(reviews)


@app.route("/public/stats", methods=["GET"])
def public_stats():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) as total FROM students")
    total_students = cur.fetchone()["total"]
    cur.execute("SELECT COUNT(*) as total FROM teachers")
    total_teachers = cur.fetchone()["total"]
    cur.execute("SELECT COUNT(*) as total FROM results")
    total_results = cur.fetchone()["total"]
    cur.execute("SELECT AVG(marks) as avg_marks FROM results")
    row = cur.fetchone()
    avg_marks = round(row["avg_marks"], 1) if row["avg_marks"] else 0
    cur.execute("SELECT COUNT(*) as passed FROM results WHERE marks >= 50")
    passed = cur.fetchone()["passed"]
    cur.execute("SELECT COUNT(*) as total FROM results")
    total = cur.fetchone()["total"]
    pass_rate = round((passed / total * 100), 1) if total > 0 else 0
    cur.execute("SELECT COUNT(DISTINCT course) as total FROM students")
    total_courses = cur.fetchone()["total"]
    cur.close()
    conn.close()
    return jsonify({
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_results": total_results,
        "avg_marks": avg_marks,
        "pass_rate": pass_rate,
        "total_courses": total_courses,
    })


@app.route("/public/testimonials", methods=["GET"])
def public_testimonials():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        """SELECT r.comment, r.rating, r.subject, s.name as student_name, s.course,
                  t.name as teacher_name
           FROM reviews r
           JOIN students s ON r.student_id = s.id
           JOIN teachers t ON r.teacher_id = t.id
           ORDER BY r.id DESC LIMIT 10"""
    )
    testimonials = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(testimonials)


@app.route("/messages", methods=["GET"])
def get_messages():
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM messages ORDER BY created_at DESC")
    messages = [dict(row) for row in cur.fetchall()]
    cur.close()
    conn.close()
    return jsonify(messages)


@app.route("/messages", methods=["POST"])
def send_message():
    data = request.get_json()
    name = data.get("name")
    email = data.get("email")
    phone = data.get("phone", "")
    subject = data.get("subject")
    message = data.get("message")
    if not name or not email or not subject or not message:
        return jsonify({"error": "Name, email, subject and message are required"}), 400
    conn = get_connection()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO messages (name, email, phone, subject, message) VALUES (%s, %s, %s, %s, %s) RETURNING *",
        (name, email, phone, subject, message),
    )
    msg = dict(cur.fetchone())
    conn.commit()
    cur.close()
    conn.close()
    return jsonify(msg), 201


@app.route("/messages/<int:mid>", methods=["PUT"])
def mark_read(mid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("UPDATE messages SET is_read = TRUE WHERE id = %s RETURNING *", (mid,))
    msg = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if msg:
        return jsonify(dict(msg))
    return jsonify({"error": "Message not found"}), 404


@app.route("/messages/<int:mid>", methods=["DELETE"])
def delete_message(mid):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM messages WHERE id = %s RETURNING id", (mid,))
    deleted = cur.fetchone()
    conn.commit()
    cur.close()
    conn.close()
    if deleted:
        return jsonify({"message": "Deleted"})
    return jsonify({"error": "Message not found"}), 404


# ==================== HEALTH CHECK (for load balancer) ====================

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


# ==================== FRONTEND (static files, served by same app) ====================

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


@app.route("/")
def serve_root():
    return send_from_directory(FRONTEND_DIR, "home.html")


@app.route("/<path:filename>")
def serve_frontend(filename):
    target = (FRONTEND_DIR / filename).resolve()
    if FRONTEND_DIR.resolve() not in target.parents and target != FRONTEND_DIR.resolve():
        return jsonify({"error": "Not found"}), 404
    if target.is_file():
        return send_from_directory(FRONTEND_DIR, filename)
    return jsonify({"error": "Not found"}), 404


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
    )
