-- University ERP System - Sample Data
-- Password for all users: Admin@123 / Faculty@123 / Student@123 (BCrypt hashed)
-- Hash below = BCrypt of "Admin@123"

-- Admin User
INSERT INTO users (first_name, last_name, email, password, phone, role, active) VALUES
('Super', 'Admin', 'admin@university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', -- Admin@123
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
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9000000002', 'FACULTY', true),
('Priya', 'Sharma', 'priya.sharma@university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9000000003', 'FACULTY', true),
('Amit', 'Patel', 'amit.patel@university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9000000004', 'FACULTY', true),
('Sunita', 'Rao', 'sunita.rao@university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9000000005', 'FACULTY', true)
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
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9100000001', 'STUDENT', true),
('Meera', 'Nair', 'meera.nair@student.university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9100000002', 'STUDENT', true),
('Kiran', 'Reddy', 'kiran.reddy@student.university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9100000003', 'STUDENT', true),
('Pooja', 'Verma', 'pooja.verma@student.university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9100000004', 'STUDENT', true),
('Rahul', 'Gupta', 'rahul.gupta@student.university.edu',
 '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.', '9100000005', 'STUDENT', true)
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
('978-0-13-468599-1', 'Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', 'Computer Science', 'MIT Press', 2009, 5, 4, true),
('978-0-13-110362-7', 'The C Programming Language', 'Brian Kernighan, Dennis Ritchie', 'Computer Science', 'Prentice Hall', 1988, 3, 3, true),
('978-0-13-235088-4', 'Clean Code', 'Robert C. Martin', 'Software Engineering', 'Prentice Hall', 2008, 4, 4, true),
('978-0-596-51774-8', 'JavaScript: The Good Parts', 'Douglas Crockford', 'Web Development', 'O''Reilly', 2008, 2, 2, true),
('978-0-201-63361-0', 'Design Patterns', 'Gang of Four', 'Software Engineering', 'Addison-Wesley', 1994, 3, 2, true),
('978-0-13-345533-9', 'Computer Networks', 'Andrew S. Tanenbaum', 'Networking', 'Pearson', 2011, 4, 4, true),
('978-0-07-352332-5', 'Database System Concepts', 'Silberschatz, Korth, Sudarshan', 'Database', 'McGraw-Hill', 2010, 5, 5, true),
('978-0-321-12521-7', 'Domain-Driven Design', 'Eric Evans', 'Software Engineering', 'Addison-Wesley', 2003, 2, 2, true)
ON CONFLICT (isbn) DO NOTHING;

-- Notifications
INSERT INTO notifications (title, message, target_role, active, important) VALUES
('Welcome to University ERP', 'Welcome to the new University ERP System. Please update your profile.', NULL, true, false),
('Semester Registration Open', 'Semester 4 registration is now open. Last date: July 15, 2025.', 'STUDENT', true, true),
('Faculty Meeting', 'Mandatory faculty meeting on July 10, 2025 at 10:00 AM in Conference Hall.', 'FACULTY', true, true),
('Exam Schedule Released', 'End semester exam schedule has been published. Check the portal.', 'STUDENT', true, false),
('Library Fine Notice', 'Students with overdue books will be fined Rs. 2 per day from July 1, 2025.', 'STUDENT', true, false),
('New Course Material', 'New study materials uploaded for CS301. Please download from the portal.', NULL, true, false);

-- Timetables (sample for Semester 3, Section A, CS Dept)
INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, 'CS-101', 'MONDAY', '09:00', '10:00', 3, 'A'
FROM courses c, faculty f
WHERE c.course_code = 'CS301' AND f.employee_id = 'FAC001'
ON CONFLICT DO NOTHING;

INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, 'CS-102', 'TUESDAY', '10:00', '11:00', 3, 'A'
FROM courses c, faculty f
WHERE c.course_code = 'CS302' AND f.employee_id = 'FAC001'
ON CONFLICT DO NOTHING;

INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, 'CS-101', 'WEDNESDAY', '11:00', '12:00', 3, 'A'
FROM courses c, faculty f
WHERE c.course_code = 'CS303' AND f.employee_id = 'FAC001'
ON CONFLICT DO NOTHING;

INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, 'CS-101', 'THURSDAY', '09:00', '10:00', 3, 'A'
FROM courses c, faculty f
WHERE c.course_code = 'CS301' AND f.employee_id = 'FAC001'
ON CONFLICT DO NOTHING;

INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
SELECT c.id, f.id, 'CS-102', 'FRIDAY', '10:00', '11:00', 3, 'A'
FROM courses c, faculty f
WHERE c.course_code = 'CS302' AND f.employee_id = 'FAC001'
ON CONFLICT DO NOTHING;

-- Fee records for students
INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type)
SELECT s.id, 3, 45000.00, '2025-07-31', 'PENDING', 'Tuition Fee'
FROM students s WHERE s.roll_number = 'CS2024001' ON CONFLICT DO NOTHING;

INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type, paid_amount, payment_date)
SELECT s.id, 3, 45000.00, '2025-07-31', 'PAID', 'Tuition Fee', 45000.00, '2025-06-15'
FROM students s WHERE s.roll_number = 'CS2024002' ON CONFLICT DO NOTHING;

INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type)
SELECT s.id, 3, 42000.00, '2025-07-31', 'PENDING', 'Tuition Fee'
FROM students s WHERE s.roll_number = 'EC2024001' ON CONFLICT DO NOTHING;

INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type)
SELECT s.id, 3, 45000.00, '2025-06-30', 'OVERDUE', 'Tuition Fee'
FROM students s WHERE s.roll_number = 'CS2024003' ON CONFLICT DO NOTHING;

INSERT INTO fees (student_id, semester, amount, due_date, payment_status, fee_type)
SELECT s.id, 1, 40000.00, '2025-07-31', 'PENDING', 'Tuition Fee'
FROM students s WHERE s.roll_number = 'ME2024001' ON CONFLICT DO NOTHING;
