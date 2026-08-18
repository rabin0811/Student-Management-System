import psycopg
from psycopg.rows import dict_row
import os

# Idempotent database initialiser used at application startup.
# Creates all tables if they do not exist and seeds sample data once.
# Safe to run on every instance boot (CREATE IF NOT EXISTS / ON CONFLICT).

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432"),
    "dbname": os.getenv("DB_NAME", "student_management"),
    "user": os.getenv("DB_USER", "postgres"),
    "password": os.getenv("DB_PASSWORD", "postgres"),
}

DDL = """
CREATE TABLE IF NOT EXISTS students (
    id         SERIAL       PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    course     VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL DEFAULT 'ismt123',
    created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);

CREATE TABLE IF NOT EXISTS teachers (
    id         SERIAL       PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL DEFAULT 'ismt123',
    department VARCHAR(100),
    phone      VARCHAR(50),
    created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_teachers_email ON teachers(email);

CREATE TABLE IF NOT EXISTS teacher_student (
    id         SERIAL PRIMARY KEY,
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE (teacher_id, student_id)
);

CREATE TABLE IF NOT EXISTS results (
    id         SERIAL        PRIMARY KEY,
    student_id INTEGER       NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject    VARCHAR(150)  NOT NULL,
    marks      NUMERIC(5,2)  NOT NULL CHECK (marks >= 0 AND marks <= 100),
    grade      VARCHAR(2),
    semester   VARCHAR(20),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_results_student ON results(student_id);

CREATE TABLE IF NOT EXISTS reviews (
    id         SERIAL        PRIMARY KEY,
    student_id INTEGER       NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    teacher_id INTEGER       NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject    VARCHAR(150),
    comment    TEXT,
    rating     INTEGER       CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id         SERIAL       PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL,
    phone      VARCHAR(50)  DEFAULT '',
    subject    VARCHAR(200) NOT NULL,
    message    TEXT         NOT NULL,
    is_read    BOOLEAN      DEFAULT FALSE,
    created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- --- Course modules (e.g. course "BSc IT" contains subject modules) ---
CREATE TABLE IF NOT EXISTS modules (
    id       SERIAL       PRIMARY KEY,
    course   VARCHAR(100) NOT NULL,
    semester VARCHAR(20)  NOT NULL,
    module   VARCHAR(150) NOT NULL,
    UNIQUE (course, semester, module)
);
CREATE INDEX IF NOT EXISTS idx_modules_course ON modules(course);

-- --- teacher teaches which modules ---
CREATE TABLE IF NOT EXISTS teacher_modules (
    id         SERIAL PRIMARY KEY,
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    module_id  INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    UNIQUE (teacher_id, module_id)
);

-- --- student enrolled in which modules ---
CREATE TABLE IF NOT EXISTS student_modules (
    id         SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    module_id  INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    UNIQUE (student_id, module_id)
);
"""

SEED_HASH = "scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a08" \
            "95e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547"

# ---- Course -> semester -> subject modules (mirrors the real ISMT programmes) ----
COURSE_MODULES = {
    "BSc IT": {
        "Semester 1": ["Software Engineering", "Computer Systems, Architectures and Networks", "Introduction to Programming"],
        "Semester 2": ["Emerging Technologies", "Specialist Project", "Full Stack Development"],
        "Semester 3": ["Agile Development and DevOps", "Database Systems", "Advanced Programming"],
        "Semester 4": ["Cyber Security", "Enterprise Project", "Secure Networks"],
        "Semester 5": ["Research", "Product Development", "Advanced Cybersecurity"],
        "Semester 6": ["Android Mobile Development", "Advanced Data Technologies", "Artificial Intelligence"],
    },
    "BSc Computer Science": {
        "Semester 1": ["Computer Science Fundamentals", "Mathematics for Computing", "Programming 1"],
        "Semester 2": ["Data Structures and Algorithms", "Computer Architecture", "Programming 2"],
        "Semester 3": ["Software Engineering", "Database Systems", "Web Development"],
        "Semester 4": ["Artificial Intelligence", "Operating Systems", "Computer Networks"],
        "Semester 5": ["Machine Learning", "Cloud Computing", "Mobile App Development"],
        "Semester 6": ["Computer Science Project", "DevOps and CI/CD", "Emerging Technologies"],
    },
    "BSc Cyber Security": {
        "Semester 1": ["Introduction to Cyber Security", "Networking Fundamentals", "Programming for Security"],
        "Semester 2": ["Operating Systems Security", "Cryptography", "Digital Forensics Fundamentals"],
        "Semester 3": ["Network Security", "Ethical Hacking", "Incident Response"],
        "Semester 4": ["Malware Analysis", "Security Operations", "Cloud Security"],
        "Semester 5": ["Advanced Digital Forensics", "Penetration Testing", "Security Governance"],
        "Semester 6": ["Cyber Security Research Project", "Threat Intelligence", "Security Consulting"],
    },
    "BBA": {
        "Semester 1": ["Business Organizations and Society", "Business Management Skills Development"],
        "Semester 2": ["Understanding Markets and Marketing", "Fundamentals of Financial Decision Making"],
        "Semester 3": ["Managing Self and Others", "Delivering Projects for Organizational Success"],
        "Semester 4": ["Integrated Marketing Practice", "Corporate Finance and Portfolio Valuation"],
        "Semester 5": ["Strategic Leadership and Collaboration", "Managing Business Continuity and Resilience"],
        "Semester 6": ["Leading and Implementing Organizational Change", "Business Consultancy Project"],
    },
    "BHM": {
        "Semester 1": ["Fundamentals of Tourism, Leisure and Hospitality", "Tourism and Heritage Management"],
        "Semester 2": ["Impacts of Festivals and Events", "Global Tourism", "Marketing and Business for the Service Sector"],
        "Semester 3": ["Tourism Fieldwork 2", "Cultural Tourism Festivals and Events"],
        "Semester 4": ["MICE: Meetings, Incentives, Conferences and Exhibitions", "Branding for the Service Sector"],
        "Semester 5": ["Service Quality", "Gastronomy", "Urban Tourism"],
        "Semester 6": ["Strategic Planning for Tourism and Leisure", "International Hospitality Management"],
    },
    "MBA": {
        "Semester 1": ["Strategic Management", "Financial Management", "Marketing Management"],
        "Semester 2": ["Human Resource Management", "Operations Management", "Business Research Methods"],
        "Semester 3": ["Leadership and Change Management", "International Business"],
        "Semester 4": ["Business Consultancy Project"],
    },
    "MSc Computing": {
        "Semester 1": ["Advanced Programming", "Database Design and Implementation", "Network Security"],
        "Semester 2": ["Cloud Computing", "Machine Learning", "Software Engineering Management"],
        "Semester 3": ["Research Methods", "Emerging Technologies in Computing"],
        "Semester 4": ["MSc Project and Dissertation"],
    },
}

STUDENTS_SEED = """
INSERT INTO students (name, course, email, password) VALUES
    ('Alice Johnson',  'BSc IT',               'alice@student.ismt.edu.np',     '{hash}'),
    ('Bob Martinez',   'BSc Computer Science', 'bob@student.ismt.edu.np',       '{hash}'),
    ('Charlie Patel',  'BSc Cyber Security',   'charlie@student.ismt.edu.np',   '{hash}'),
    ('Diana Kim',      'BBA',                  'diana@student.ismt.edu.np',     '{hash}'),
    ('Ethan Brown',    'BSc IT',               'ethan@student.ismt.edu.np',     '{hash}')
ON CONFLICT (email) DO NOTHING;
""".replace("{hash}", SEED_HASH)

TEACHERS_SEED = """
INSERT INTO teachers (name, email, password, department, phone) VALUES
    ('Dr. Rajesh Kumar',  'rajesh@ismt.edu.np', '{hash}', 'Computer Science',    '+977-9841000001'),
    ('Dr. Sunita Sharma', 'sunita@ismt.edu.np', '{hash}', 'Information Technology', '+977-9841000002'),
    ('Prof. Amit Thapa',  'amit@ismt.edu.np',   '{hash}', 'Business & Management',  '+977-9841000003'),
    ('Eng. Bibek Gurung', 'bibek@ismt.edu.np',  '{hash}', 'Cyber Security',      '+977-9841000004')
ON CONFLICT (email) DO NOTHING;
""".replace("{hash}", SEED_HASH)


def enroll_student_modules(conn, student_id, course):
    """Enroll a student into every module of their course (link student<->modules)."""
    cur = conn.cursor()
    cur.execute(
        """INSERT INTO student_modules (student_id, module_id)
           SELECT %s, id FROM modules WHERE course = %s
           ON CONFLICT (student_id, module_id) DO NOTHING""",
        (student_id, course),
    )
    conn.commit()
    cur.close()


def seed():
    """Seed modules, then users and their links (idempotent)."""
    conn = psycopg.connect(**DB_CONFIG, row_factory=dict_row)
    try:
        with conn.cursor() as cur:
            # modules
            for course, sems in COURSE_MODULES.items():
                for semester, modules in sems.items():
                    for mod in modules:
                        cur.execute(
                            "INSERT INTO modules (course, semester, module) VALUES (%s,%s,%s) "
                            "ON CONFLICT (course, semester, module) DO NOTHING",
                            (course, semester, mod),
                        )
            conn.commit()

            # users (only if empty)
            cur.execute("SELECT COUNT(*) AS c FROM students")
            if cur.fetchone()["c"] == 0:
                cur.execute(STUDENTS_SEED)
            cur.execute(TEACHERS_SEED)

            # teacher <-> modules links (teachers always upserted above, so ids are stable)
            cur.execute("""
                INSERT INTO teacher_modules (teacher_id, module_id)
                SELECT t.teacher_id, m.id
                FROM (VALUES
                    (1, 'BSc IT', 'Semester 1', 'Software Engineering'),
                    (1, 'BSc IT', 'Semester 3', 'Advanced Programming'),
                    (1, 'BSc Computer Science', 'Semester 3', 'Software Engineering'),
                    (2, 'BSc IT', 'Semester 2', 'Emerging Technologies'),
                    (2, 'BSc Cyber Security', 'Semester 3', 'Network Security'),
                    (3, 'BBA', 'Semester 1', 'Understanding Markets and Marketing'),
                    (3, 'BBA', 'Semester 4', 'Integrated Marketing Practice'),
                    (4, 'BSc Cyber Security', 'Semester 3', 'Ethical Hacking')
                ) AS t(teacher_id, course, semester, module)
                JOIN modules m ON m.course = t.course
                               AND m.semester = t.semester
                               AND m.module = t.module
                JOIN teachers te ON te.id = t.teacher_id
                ON CONFLICT (teacher_id, module_id) DO NOTHING
            """)
            conn.commit()

            # student <-> modules: enroll everyone into the modules of their course
            cur.execute("SELECT id, course FROM students")
            for row in cur.fetchall():
                cur.execute(
                    """INSERT INTO student_modules (student_id, module_id)
                       SELECT %s, m.id FROM modules m WHERE m.course = %s
                       ON CONFLICT (student_id, module_id) DO NOTHING""",
                    (row["id"], row["course"]),
                )
            conn.commit()
    finally:
        conn.close()
    print("[init_db] schema and seed data ok")


def ensure_database():
    try:
        admin_config = {**DB_CONFIG, "dbname": "postgres", "autocommit": True}
        with psycopg.connect(**admin_config) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_CONFIG["dbname"],))
                if cur.fetchone() is None:
                    cur.execute('CREATE DATABASE "' + DB_CONFIG["dbname"] + '"')
                    print("[init_db] created database " + DB_CONFIG["dbname"])
                else:
                    print("[init_db] database already exists: " + DB_CONFIG["dbname"])
    except Exception as exc:
        print(f"[init_db] WARNING: ensure_database failed ({exc})")


def init_db():
    ensure_database()
    try:
        conn = psycopg.connect(**DB_CONFIG, row_factory=dict_row)
    except Exception as exc:
        print(f"[init_db] WARNING: cannot connect to DB ({exc})")
        return False
    try:
        with conn.cursor() as cur:
            cur.execute(DDL)
        conn.commit()
    finally:
        conn.close()
    seed()
    return True


if __name__ == "__main__":
    init_db()