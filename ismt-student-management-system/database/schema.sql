-- ============================================================
-- ISMT College - Student Management System (PostgreSQL Schema)
-- Set up:
--   1. Run this file as the postgres superuser:
--        psql -U postgres -h localhost -f schema.sql
--   2. Default app credentials (db.py): postgres / postgres
-- ============================================================

DROP DATABASE IF EXISTS student_management;
CREATE DATABASE student_management;

\c student_management;

-- ------------------------------------------------------------
-- 1. students
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id        SERIAL       PRIMARY KEY,
    name      VARCHAR(100) NOT NULL,
    course    VARCHAR(100) NOT NULL,
    email     VARCHAR(100) NOT NULL UNIQUE,
    password  VARCHAR(255) NOT NULL DEFAULT 'ismt123',
    created_at TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);

-- ------------------------------------------------------------
-- 2. teachers
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 3. teacher_student (many-to-many assignment)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS teacher_student (
    id         SERIAL PRIMARY KEY,
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE (teacher_id, student_id)
);

-- ------------------------------------------------------------
-- 4. results
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 5. reviews (student feedback on teachers)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
    id         SERIAL        PRIMARY KEY,
    student_id INTEGER       NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    teacher_id INTEGER       NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    subject    VARCHAR(150),
    comment    TEXT,
    rating     INTEGER       CHECK (rating BETWEEN 1 AND 5),
    created_at TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 6. messages (contact-form inquiries)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- SEED DATA (password for every account below = ismt123)
-- hash generated with werkzeug generate_password_hash('ismt123')
-- ------------------------------------------------------------

INSERT INTO students (name, course, email, password) VALUES
    ('Alice Johnson',  'BSc IT',            'alice@student.ismt.edu.np',   'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547'),
    ('Bob Martinez',   'BSc Computer Science','bob@student.ismt.edu.np',   'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547'),
    ('Charlie Patel',  'BSc Cyber Security', 'charlie@student.ismt.edu.np', 'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547'),
    ('Diana Kim',      'BBA',               'diana@student.ismt.edu.np',  'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547'),
    ('Ethan Brown',    'BSc IT',            'ethan@student.ismt.edu.np',  'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547');

INSERT INTO teachers (name, email, password, department, phone) VALUES
    ('Dr. Rajesh Kumar', 'rajesh@ismt.edu.np', 'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547', 'Computer Science', '+977-9841000001'),
    ('Dr. Sunita Sharma', 'sunita@ismt.edu.np', 'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547', 'Information Technology', '+977-9841000002'),
    ('Prof. Amit Thapa', 'amit@ismt.edu.np', 'scrypt:32768:8:1$qs837HhJCVuOg9yy$8beaf0eb0395b13937a099c04a0c80309b0a0895e92c642104154d22e6450172544b6038192e831f4446453525d90c49af428c04d8e9cdf7f5bcf59697d81547', 'Business & Management', '+977-9841000003');

INSERT INTO teacher_student (teacher_id, student_id) VALUES
    (1, 1), (1, 2), (1, 5),
    (2, 3), (2, 4),
    (3, 4), (3, 5);

INSERT INTO results (student_id, subject, marks, grade, semester) VALUES
    (1, 'Software Engineering',            88, 'A',  'Semester 1'),
    (1, 'Full Stack Development',          92, 'A+', 'Semester 2'),
    (1, 'Database Systems',                75, 'B+', 'Semester 3'),
    (2, 'Data Structures and Algorithms',  81, 'A',  'Semester 2'),
    (2, 'Machine Learning',                67, 'B',  'Semester 5'),
    (3, 'Network Security',                74, 'B+', 'Semester 3'),
    (3, 'Ethical Hacking',                 85, 'A',  'Semester 3'),
    (4, 'Marketing and Markets',           70, 'B+', 'Semester 2'),
    (4, 'Corporate Finance',               58, 'C',  'Semester 4'),
    (5, 'Software Engineering',            64, 'B',  'Semester 3'),
    (5, 'Advanced Data Technologies',      79, 'B+', 'Semester 6');

INSERT INTO reviews (student_id, teacher_id, subject, comment, rating) VALUES
    (1, 1, 'Software Engineering', 'Dr. Rajesh explains complex topics very clearly. Highly recommended!', 5),
    (2, 1, 'Data Structures',      'Great lectures but the labs are quite challenging.', 4),
    (3, 2, 'Network Security',     'Dr. Sunita makes security topics engaging with real cases.', 5),
    (4, 3, 'Marketing',            'Prof. Amit uses great real-world examples from Nepali businesses.', 4);

INSERT INTO messages (name, email, phone, subject, message) VALUES
    ('Sita Gurung', 'sita.gurung@gmail.com', '+977-9812345678', 'Admission Inquiry', 'Hello, I would like to know about the BSc IT admission process for the next intake.'),
    ('Ramesh KC', 'ramesh.kc@gmail.com', '+977-9823456789', 'Fee Structure', 'Please share the fee structure for the MBA program.'),
    ('Nisha Shrestha', 'nisha.shrestha@gmail.com', '', 'Scholarship', 'Do you offer scholarships for MSc Computing students?');
