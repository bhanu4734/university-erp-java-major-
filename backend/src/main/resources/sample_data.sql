-- University ERP System - Sample Data
-- Passwords (BCrypt hashed): admin = Admin@123, faculty = Faculty@123, students = Student@123
-- Safe to re-run: every insert skips rows that already exist.

-- Admin User
INSERT INTO users (first_name, last_name, email, password, phone, role, active) VALUES
('Super', 'Admin', 'admin@university.edu',
 '$2a$10$0S1WThfj1xK9c4wLiYWetuuGx4WPHOZUunq0s6Rz2TS9rM3kCu6aC', -- Admin@123
 '9000000001', 'ADMIN', true)
ON CONFLICT (email) DO NOTHING;

-- Departments
INSERT INTO departments (department_name, description, active) VALUES
('Computer Science', 'Department of Computer Science and Engineering', true),
('Electronics', 'Department of Electronics and Communication Engineering', true),
('Mechanical', 'Department of Mechanical Engineering', true),
('Civil', 'Department of Civil Engineering', true),
('Business Administration', 'Department of Business Administration and Management', true)
ON CONFLICT (department_name) DO NOTHING;

-- Faculty Users (password = Faculty@123)
INSERT INTO users (first_name, last_name, email, password, phone, role, active) VALUES
('Rajesh', 'Kumar', 'rajesh.kumar@university.edu',
 '$2a$10$vjOAsRMH3D7V8sh9L75/c.tKEvP5qtevQVS.rwMln.2j9d/jFQzVq', '9000000002', 'FACULTY', true),
('Priya', 'Sharma', 'priya.sharma@university.edu',
 '$2a$10$vjOAsRMH3D7V8sh9L75/c.tKEvP5qtevQVS.rwMln.2j9d/jFQzVq', '9000000003', 'FACULTY', true),
('Amit', 'Patel', 'amit.patel@university.edu',
 '$2a$10$vjOAsRMH3D7V8sh9L75/c.tKEvP5qtevQVS.rwMln.2j9d/jFQzVq', '9000000004', 'FACULTY', true),
('Sunita', 'Rao', 'sunita.rao@university.edu',
 '$2a$10$vjOAsRMH3D7V8sh9L75/c.tKEvP5qtevQVS.rwMln.2j9d/jFQzVq', '9000000005', 'FACULTY', true)
ON CONFLICT (email) DO NOTHING;

-- Faculty Records
INSERT INTO faculty (user_id, employee_id, department_id, designation, qualification, experience)
SELECT u.id, 'FAC001', d.id, 'Professor', 'Ph.D. Computer Science', 12
FROM users u, departments d
WHERE u.email = 'rajesh.kumar@university.edu' AND d.department_name = 'Computer Science'
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO faculty (user_id, employee_id, department_id, designation, qualification, experience)
SELECT u.id, 'FAC002', d.id, 'Associate Professor', 'M.Tech Electronics', 8
FROM users u, departments d
WHERE u.email = 'priya.sharma@university.edu' AND d.department_name = 'Electronics'
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO faculty (user_id, employee_id, department_id, designation, qualification, experience)
SELECT u.id, 'FAC003', d.id, 'Assistant Professor', 'M.E. Mechanical', 5
FROM users u, departments d
WHERE u.email = 'amit.patel@university.edu' AND d.department_name = 'Mechanical'
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO faculty (user_id, employee_id, department_id, designation, qualification, experience)
SELECT u.id, 'FAC004', d.id, 'Professor', 'Ph.D. Business Management', 15
FROM users u, departments d
WHERE u.email = 'sunita.rao@university.edu' AND d.department_name = 'Business Administration'
ON CONFLICT (employee_id) DO NOTHING;

-- Student Users (password = Student@123)
INSERT INTO users (first_name, last_name, email, password, phone, role, active) VALUES
('Arjun', 'Singh', 'arjun.singh@student.university.edu',
 '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS', '9100000001', 'STUDENT', true),
('Meera', 'Nair', 'meera.nair@student.university.edu',
 '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS', '9100000002', 'STUDENT', true),
('Kiran', 'Reddy', 'kiran.reddy@student.university.edu',
 '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS', '9100000003', 'STUDENT', true),
('Pooja', 'Verma', 'pooja.verma@student.university.edu',
 '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS', '9100000004', 'STUDENT', true),
('Rahul', 'Gupta', 'rahul.gupta@student.university.edu',
 '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS', '9100000005', 'STUDENT', true)
ON CONFLICT (email) DO NOTHING;

-- Student Records
INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year, guardian_name, guardian_phone)
SELECT u.id, 'CS2024001', d.id, 3, 'A', 2024, 'Mr. Singh', '9200000001'
FROM users u, departments d
WHERE u.email = 'arjun.singh@student.university.edu' AND d.department_name = 'Computer Science'
ON CONFLICT (roll_number) DO NOTHING;

INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year, guardian_name, guardian_phone)
SELECT u.id, 'CS2024002', d.id, 3, 'A', 2024, 'Mrs. Nair', '9200000002'
FROM users u, departments d
WHERE u.email = 'meera.nair@student.university.edu' AND d.department_name = 'Computer Science'
ON CONFLICT (roll_number) DO NOTHING;

INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year, guardian_name, guardian_phone)
SELECT u.id, 'EC2024001', d.id, 3, 'B', 2024, 'Mr. Reddy', '9200000003'
FROM users u, departments d
WHERE u.email = 'kiran.reddy@student.university.edu' AND d.department_name = 'Electronics'
ON CONFLICT (roll_number) DO NOTHING;

INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year, guardian_name, guardian_phone)
SELECT u.id, 'CS2024003', d.id, 3, 'A', 2024, 'Mr. Verma', '9200000004'
FROM users u, departments d
WHERE u.email = 'pooja.verma@student.university.edu' AND d.department_name = 'Computer Science'
ON CONFLICT (roll_number) DO NOTHING;

INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year, guardian_name, guardian_phone)
SELECT u.id, 'ME2024001', d.id, 1, 'A', 2024, 'Mrs. Gupta', '9200000005'
FROM users u, departments d
WHERE u.email = 'rahul.gupta@student.university.edu' AND d.department_name = 'Mechanical'
ON CONFLICT (roll_number) DO NOTHING;

-- Courses
INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
SELECT 'CS301', 'Data Structures and Algorithms', 4, 3, id, 'Core DS and algorithms course', true
FROM departments WHERE department_name = 'Computer Science' ON CONFLICT (course_code) DO NOTHING;

INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
SELECT 'CS302', 'Database Management Systems', 3, 3, id, 'RDBMS and SQL fundamentals', true
FROM departments WHERE department_name = 'Computer Science' ON CONFLICT (course_code) DO NOTHING;

INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
SELECT 'CS303', 'Operating Systems', 4, 3, id, 'OS concepts and design', true
FROM departments WHERE department_name = 'Computer Science' ON CONFLICT (course_code) DO NOTHING;

INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
SELECT 'EC301', 'Digital Electronics', 4, 3, id, 'Digital logic and circuits', true
FROM departments WHERE department_name = 'Electronics' ON CONFLICT (course_code) DO NOTHING;

INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
SELECT 'ME101', 'Engineering Mechanics', 4, 1, id, 'Statics and dynamics fundamentals', true
FROM departments WHERE department_name = 'Mechanical' ON CONFLICT (course_code) DO NOTHING;

-- Library Books
INSERT INTO library_books (isbn, title, author, category, publisher, publish_year, total_copies, available_copies, availability) VALUES
('978-0-13-468599-1', 'Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', 'Computer Science', 'MIT Press', 2009, 5, 5, true),
('978-0-13-110362-7', 'The C Programming Language', 'Brian Kernighan, Dennis Ritchie', 'Computer Science', 'Prentice Hall', 1988, 3, 3, true),
('978-0-13-235088-4', 'Clean Code', 'Robert C. Martin', 'Software Engineering', 'Prentice Hall', 2008, 4, 4, true),
('978-0-596-51774-8', 'JavaScript: The Good Parts', 'Douglas Crockford', 'Web Development', 'O''Reilly', 2008, 2, 2, true),
('978-0-201-63361-0', 'Design Patterns', 'Gang of Four', 'Software Engineering', 'Addison-Wesley', 1994, 3, 3, true),
('978-0-13-345533-9', 'Computer Networks', 'Andrew S. Tanenbaum', 'Networking', 'Pearson', 2011, 4, 4, true),
('978-0-07-352332-5', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', 'Database', 'McGraw-Hill', 2010, 5, 5, true),
('978-0-321-12521-7', 'Domain-Driven Design', 'Eric Evans', 'Software Engineering', 'Addison-Wesley', 2003, 2, 2, true)
ON CONFLICT (isbn) DO NOTHING;

-- Notifications (these tables have no natural unique key, so guard with NOT EXISTS)
INSERT INTO notifications (title, message, target_role, active, important)
SELECT v.title, v.message, v.target_role, true, v.important
FROM (VALUES
    ('Welcome to University ERP', 'Welcome to the new University ERP System. Please update your profile.', NULL, false),
    ('Semester Registration Open', 'Semester 4 registration is now open. Last date: July 15, 2025.', 'STUDENT', true),
    ('Faculty Meeting', 'Mandatory faculty meeting on July 10, 2025 at 10:00 AM in Conference Hall.', 'FACULTY', true),
    ('Exam Schedule Released', 'End semester exam schedule has been published. Check the portal.', 'STUDENT', false),
    ('Library Fine Notice', 'Students with overdue books are fined Rs. 5 per day.', 'STUDENT', false),
    ('New Course Material', 'New study materials uploaded for CS301. Please download from the portal.', NULL, false)
) AS v(title, message, target_role, important)
WHERE NOT EXISTS (SELECT 1 FROM notifications n WHERE n.title = v.title);

-- Timetables (who teaches what, and when). Students can only register for a course
-- under a faculty member who has a slot for it.
INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, v.classroom, v.day, v.start_time::time, v.end_time::time, v.semester, v.section
FROM (VALUES
    ('CS301', 'FAC001', 'CS-101', 'MONDAY',    '09:00', '10:00', 3, 'A'),
    ('CS302', 'FAC001', 'CS-102', 'TUESDAY',   '10:00', '11:00', 3, 'A'),
    ('CS303', 'FAC001', 'CS-101', 'WEDNESDAY', '11:00', '12:00', 3, 'A'),
    ('CS301', 'FAC001', 'CS-101', 'THURSDAY',  '09:00', '10:00', 3, 'A'),
    ('CS302', 'FAC001', 'CS-102', 'FRIDAY',    '10:00', '11:00', 3, 'A'),
    ('EC301', 'FAC002', 'EC-201', 'MONDAY',    '11:00', '12:00', 3, 'B'),
    ('EC301', 'FAC002', 'EC-201', 'WEDNESDAY', '09:00', '10:00', 3, 'B'),
    ('ME101', 'FAC003', 'ME-001', 'TUESDAY',   '09:00', '10:00', 1, 'A'),
    ('ME101', 'FAC003', 'ME-001', 'THURSDAY',  '11:00', '12:00', 1, 'A')
) AS v(course_code, employee_id, classroom, day, start_time, end_time, semester, section)
JOIN courses c ON c.course_code = v.course_code
JOIN faculty f ON f.employee_id = v.employee_id
WHERE NOT EXISTS (
    SELECT 1 FROM timetables t
    WHERE t.course_id = c.id AND t.faculty_id = f.id AND t.day = v.day AND t.start_time = v.start_time::time
);

-- Fee records for students
INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type, paid_amount, payment_date)
SELECT s.id, v.semester, v.amount, v.due_date::date, v.status, 'Tuition Fee', v.paid_amount, v.payment_date::date
FROM (VALUES
    ('CS2024001', 3, 45000.00, '2025-07-31', 'PENDING', NULL::numeric, NULL),
    ('CS2024002', 3, 45000.00, '2025-07-31', 'PAID',    45000.00,      '2025-06-15'),
    ('EC2024001', 3, 42000.00, '2025-07-31', 'PENDING', NULL::numeric, NULL),
    ('CS2024003', 3, 45000.00, '2025-06-30', 'OVERDUE', NULL::numeric, NULL),
    ('ME2024001', 1, 40000.00, '2025-07-31', 'PENDING', NULL::numeric, NULL)
) AS v(roll_number, semester, amount, due_date, status, paid_amount, payment_date)
JOIN students s ON s.roll_number = v.roll_number
WHERE NOT EXISTS (
    SELECT 1 FROM fees f WHERE f.student_id = s.id AND f.semester = v.semester AND f.fee_type = 'Tuition Fee'
);
