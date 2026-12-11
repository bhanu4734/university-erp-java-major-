-- ============================================================================
-- University ERP - large realistic demo data set
--
-- Run AFTER schema.sql and sample_data.sql:
--   psql -U postgres -d university_erp -f backend/src/main/resources/demo_data.sql
--
-- Adds 8 departments, ~48 faculty, ~770 students, 192 courses, a clash-free timetable,
-- course registrations, a full semester of attendance, past-semester results, assignments
-- and submissions, fee records with a payment ledger, a library with circulation history
-- and notices. All dates are relative to the day the script runs, so it always looks current.
-- The 10 demo accounts from sample_data.sql keep their logins and get coherent data too.
--
-- Runs once: it does nothing if the demo data is already present.
-- Passwords: every generated faculty account uses Faculty@123, every student Student@123.
-- ============================================================================

DO $$
DECLARE
    ay            INT;          -- academic year in progress (starts in August)
    sem_start     DATE;         -- start of the current (odd) semester
    fac_hash      CONSTANT TEXT := '$2a$10$vjOAsRMH3D7V8sh9L75/c.tKEvP5qtevQVS.rwMln.2j9d/jFQzVq';
    stu_hash      CONSTANT TEXT := '$2a$10$QTWK2S5G7frBlDPoV3MG3u.j16.GWuJASlJunQ.a77v.e8wxWRyUS';
    s_first       TEXT[] := ARRAY['Aarav','Aditi','Aditya','Akash','Ananya','Anika','Aniket','Anjali','Arnav','Avni',
                                  'Ayaan','Bhavya','Chetan','Deepika','Dev','Divya','Gaurav','Ishaan','Ishita','Karan',
                                  'Kavya','Krishna','Lakshmi','Manav','Mansi','Mihir','Neha','Nikhil','Nisha','Ojas',
                                  'Pranav','Priyanka','Rachit','Radhika','Rajat','Ritika','Rohan','Saanvi','Sahil','Sakshi',
                                  'Sameer','Sanjana','Shreya','Siddharth','Simran','Sneha','Tanvi','Tanmay','Tejas','Uday',
                                  'Varun','Vedika','Vihaan','Vikram','Yash','Zoya','Harsh','Riya','Kunal','Diya'];
    s_last        TEXT[] := ARRAY['Sharma','Verma','Iyer','Reddy','Menon','Pillai','Gupta','Agarwal','Joshi','Kulkarni',
                                  'Deshpande','Patil','Chauhan','Rathore','Mishra','Pandey','Tiwari','Banerjee','Chatterjee','Mukherjee',
                                  'Das','Bose','Sen','Ghosh','Krishnan','Rao','Naidu','Shetty','Kamath','Hegde',
                                  'Bhat','Malhotra','Kapoor','Khanna','Mehta','Shah','Desai','Trivedi','Saxena','Srivastava',
                                  'Yadav','Chaudhary','Thakur','Bhatt','Jain','Goel','Arora','Sethi','Ahuja','Dutta'];
    f_first       TEXT[] := ARRAY['Anil','Sunil','Ramesh','Suresh','Mahesh','Lakshmi','Kavitha','Meenakshi','Vijay','Sanjay',
                                  'Ravi','Shalini','Rekha','Usha','Prakash','Venkatesh','Srinivas','Geeta','Anand','Manoj',
                                  'Deepa','Rajiv','Sudha','Arvind','Padma','Gopal','Nandini','Ashok','Vandana','Harish'];
    d             RECORD;
    v_user        BIGINT;
    v_email       TEXT;
    v_first       TEXT;
    v_last        TEXT;
    n_fac         INT := 0;
    n_stu         INT := 0;
    i             INT;
    k             INT;
    si            INT;
    sec           INT;
    cnt           INT;
    counter       INT;
    v_fac         BIGINT;
    designations  TEXT[] := ARRAY['Professor','Professor','Associate Professor','Associate Professor',
                                  'Assistant Professor','Assistant Professor'];
BEGIN
    IF EXISTS (SELECT 1 FROM departments WHERE department_name = 'Information Technology') THEN
        RAISE NOTICE 'Demo data already present - nothing to do';
        RETURN;
    END IF;

    PERFORM setseed(0.4242);
    ay := CASE WHEN EXTRACT(MONTH FROM CURRENT_DATE) >= 7 THEN EXTRACT(YEAR FROM CURRENT_DATE)::INT
               ELSE EXTRACT(YEAR FROM CURRENT_DATE)::INT - 1 END;
    sem_start := make_date(ay, 8, 1);

    -- ── Departments ─────────────────────────────────────────────────────────
    INSERT INTO departments (department_name, description, active) VALUES
        ('Information Technology', 'Department of Information Technology', true),
        ('Electrical Engineering', 'Department of Electrical and Electronics Engineering', true),
        ('Biotechnology', 'Department of Biotechnology', true)
    ON CONFLICT (department_name) DO NOTHING;
    UPDATE departments SET description = 'Department of Civil Engineering' WHERE department_name = 'Civil';

    CREATE TEMP TABLE dmap (code TEXT PRIMARY KEY, dept_id BIGINT, tuition NUMERIC, discipline TEXT, ord INT) ON COMMIT DROP;
    INSERT INTO dmap
    SELECT v.code, dp.id, v.tuition, v.discipline, v.ord
    FROM (VALUES ('CS','Computer Science',        85000, 'Computer Science',        1),
                 ('IT','Information Technology',  82000, 'Information Technology',  2),
                 ('EC','Electronics',             78000, 'Electronics',             3),
                 ('EE','Electrical Engineering',  76000, 'Electrical Engineering',  4),
                 ('ME','Mechanical',              75000, 'Mechanical Engineering',  5),
                 ('CE','Civil',                   72000, 'Civil Engineering',       6),
                 ('BT','Biotechnology',           70000, 'Biotechnology',           7),
                 ('BA','Business Administration', 65000, 'Management',              8)
         ) AS v(code, name, tuition, discipline, ord)
    JOIN departments dp ON dp.department_name = v.name;

    -- ── Courses: 3 per semester per department, semesters 1-8 ───────────────
    CREATE TEMP TABLE cdef (code TEXT, sem INT, n INT, name TEXT, credits INT) ON COMMIT DROP;
    INSERT INTO cdef VALUES
    ('CS',1,1,'Programming in C',4),('CS',1,2,'Engineering Mathematics I',4),('CS',1,3,'Digital Logic Design',3),
    ('CS',2,1,'Object Oriented Programming with Java',4),('CS',2,2,'Engineering Mathematics II',4),('CS',2,3,'Discrete Mathematics',3),
    ('CS',3,1,'Data Structures and Algorithms',4),('CS',3,2,'Database Management Systems',3),('CS',3,3,'Operating Systems',4),
    ('CS',4,1,'Design and Analysis of Algorithms',4),('CS',4,2,'Computer Organization and Architecture',4),('CS',4,3,'Theory of Computation',3),
    ('CS',5,1,'Computer Networks',4),('CS',5,2,'Software Engineering',3),('CS',5,3,'Compiler Design',4),
    ('CS',6,1,'Artificial Intelligence',4),('CS',6,2,'Web Technologies',3),('CS',6,3,'Distributed Systems',4),
    ('CS',7,1,'Machine Learning',4),('CS',7,2,'Cloud Computing',3),('CS',7,3,'Information Security',3),
    ('CS',8,1,'Deep Learning',4),('CS',8,2,'Big Data Analytics',3),('CS',8,3,'Major Project',6),

    ('IT',1,1,'Fundamentals of Programming',4),('IT',1,2,'Engineering Mathematics I',4),('IT',1,3,'Introduction to Information Technology',3),
    ('IT',2,1,'Python Programming',4),('IT',2,2,'Engineering Mathematics II',4),('IT',2,3,'Data Communication',3),
    ('IT',3,1,'Data Structures',4),('IT',3,2,'Object Oriented Analysis and Design',3),('IT',3,3,'Computer Graphics',3),
    ('IT',4,1,'Database Systems',4),('IT',4,2,'Operating System Concepts',4),('IT',4,3,'Probability and Statistics',3),
    ('IT',5,1,'Software Testing',3),('IT',5,2,'Network Programming',4),('IT',5,3,'Full Stack Development',4),
    ('IT',6,1,'Mobile Application Development',4),('IT',6,2,'Data Mining',3),('IT',6,3,'Cryptography',3),
    ('IT',7,1,'DevOps and Automation',3),('IT',7,2,'Natural Language Processing',4),('IT',7,3,'Blockchain Technology',3),
    ('IT',8,1,'Cyber Forensics',3),('IT',8,2,'Enterprise Systems',3),('IT',8,3,'Major Project',6),

    ('EC',1,1,'Basic Electronics',4),('EC',1,2,'Engineering Mathematics I',4),('EC',1,3,'Engineering Physics',3),
    ('EC',2,1,'Network Analysis',4),('EC',2,2,'Engineering Mathematics II',4),('EC',2,3,'Electronic Devices',3),
    ('EC',3,1,'Digital Electronics',4),('EC',3,2,'Signals and Systems',4),('EC',3,3,'Analog Circuits',3),
    ('EC',4,1,'Electromagnetic Theory',4),('EC',4,2,'Linear Integrated Circuits',3),('EC',4,3,'Microprocessors and Microcontrollers',4),
    ('EC',5,1,'Analog and Digital Communication',4),('EC',5,2,'Control Systems',3),('EC',5,3,'Digital Signal Processing',4),
    ('EC',6,1,'VLSI Design',4),('EC',6,2,'Antennas and Wave Propagation',3),('EC',6,3,'Embedded Systems',4),
    ('EC',7,1,'Wireless Communication',4),('EC',7,2,'Optical Fiber Communication',3),('EC',7,3,'Internet of Things',3),
    ('EC',8,1,'Satellite Communication',3),('EC',8,2,'Radar Systems',3),('EC',8,3,'Major Project',6),

    ('EE',1,1,'Basic Electrical Engineering',4),('EE',1,2,'Engineering Mathematics I',4),('EE',1,3,'Engineering Chemistry',3),
    ('EE',2,1,'Circuit Theory',4),('EE',2,2,'Engineering Mathematics II',4),('EE',2,3,'Electrical Workshop',2),
    ('EE',3,1,'Electrical Machines I',4),('EE',3,2,'Electrical Measurements',3),('EE',3,3,'Analog Electronics',3),
    ('EE',4,1,'Electrical Machines II',4),('EE',4,2,'Power Systems I',4),('EE',4,3,'Control Engineering',3),
    ('EE',5,1,'Power Electronics',4),('EE',5,2,'Power Systems II',4),('EE',5,3,'Microcontroller Applications',3),
    ('EE',6,1,'Switchgear and Protection',4),('EE',6,2,'Electric Drives',3),('EE',6,3,'High Voltage Engineering',3),
    ('EE',7,1,'Renewable Energy Systems',3),('EE',7,2,'Smart Grid Technology',3),('EE',7,3,'Utilization of Electrical Energy',3),
    ('EE',8,1,'Electric Vehicles',3),('EE',8,2,'Power Quality',3),('EE',8,3,'Major Project',6),

    ('ME',1,1,'Engineering Mechanics',4),('ME',1,2,'Engineering Mathematics I',4),('ME',1,3,'Engineering Graphics',3),
    ('ME',2,1,'Manufacturing Processes',4),('ME',2,2,'Engineering Mathematics II',4),('ME',2,3,'Material Science',3),
    ('ME',3,1,'Thermodynamics',4),('ME',3,2,'Strength of Materials',4),('ME',3,3,'Fluid Mechanics',3),
    ('ME',4,1,'Kinematics of Machines',4),('ME',4,2,'Applied Thermodynamics',4),('ME',4,3,'Machine Drawing',2),
    ('ME',5,1,'Dynamics of Machinery',4),('ME',5,2,'Heat and Mass Transfer',4),('ME',5,3,'Design of Machine Elements',4),
    ('ME',6,1,'Refrigeration and Air Conditioning',3),('ME',6,2,'Metrology and Measurements',3),('ME',6,3,'CAD/CAM',3),
    ('ME',7,1,'Automobile Engineering',3),('ME',7,2,'Finite Element Analysis',4),('ME',7,3,'Industrial Engineering',3),
    ('ME',8,1,'Robotics',3),('ME',8,2,'Power Plant Engineering',3),('ME',8,3,'Major Project',6),

    ('CE',1,1,'Engineering Mechanics for Civil Engineers',4),('CE',1,2,'Engineering Mathematics I',4),('CE',1,3,'Engineering Drawing',3),
    ('CE',2,1,'Surveying I',4),('CE',2,2,'Engineering Mathematics II',4),('CE',2,3,'Building Materials',3),
    ('CE',3,1,'Surveying II',4),('CE',3,2,'Mechanics of Solids',4),('CE',3,3,'Fluid Mechanics for Civil Engineers',3),
    ('CE',4,1,'Structural Analysis I',4),('CE',4,2,'Concrete Technology',3),('CE',4,3,'Geotechnical Engineering',4),
    ('CE',5,1,'Structural Analysis II',4),('CE',5,2,'Design of RC Structures',4),('CE',5,3,'Transportation Engineering',3),
    ('CE',6,1,'Design of Steel Structures',4),('CE',6,2,'Environmental Engineering',3),('CE',6,3,'Hydrology and Water Resources',3),
    ('CE',7,1,'Estimation and Costing',3),('CE',7,2,'Construction Management',3),('CE',7,3,'Earthquake Engineering',3),
    ('CE',8,1,'Bridge Engineering',3),('CE',8,2,'Urban Planning',3),('CE',8,3,'Major Project',6),

    ('BT',1,1,'Cell Biology',4),('BT',1,2,'Engineering Mathematics I',4),('BT',1,3,'General Chemistry',3),
    ('BT',2,1,'Biochemistry',4),('BT',2,2,'Engineering Mathematics II',4),('BT',2,3,'Microbiology',3),
    ('BT',3,1,'Molecular Biology',4),('BT',3,2,'Genetics',4),('BT',3,3,'Bioanalytical Techniques',3),
    ('BT',4,1,'Immunology',4),('BT',4,2,'Enzyme Technology',3),('BT',4,3,'Bioprocess Principles',4),
    ('BT',5,1,'Genetic Engineering',4),('BT',5,2,'Bioinformatics',4),('BT',5,3,'Plant Biotechnology',3),
    ('BT',6,1,'Animal Biotechnology',3),('BT',6,2,'Fermentation Technology',4),('BT',6,3,'Downstream Processing',3),
    ('BT',7,1,'Pharmaceutical Biotechnology',3),('BT',7,2,'Bioethics and IPR',2),('BT',7,3,'Environmental Biotechnology',3),
    ('BT',8,1,'Industrial Biotechnology',3),('BT',8,2,'Genomics and Proteomics',3),('BT',8,3,'Major Project',6),

    ('BA',1,1,'Principles of Management',4),('BA',1,2,'Business Economics',4),('BA',1,3,'Financial Accounting',4),
    ('BA',2,1,'Organizational Behaviour',4),('BA',2,2,'Business Statistics',4),('BA',2,3,'Business Communication',3),
    ('BA',3,1,'Marketing Management',4),('BA',3,2,'Cost Accounting',4),('BA',3,3,'Business Law',3),
    ('BA',4,1,'Human Resource Management',4),('BA',4,2,'Financial Management',4),('BA',4,3,'Operations Management',3),
    ('BA',5,1,'Consumer Behaviour',3),('BA',5,2,'Investment Analysis',4),('BA',5,3,'Entrepreneurship Development',3),
    ('BA',6,1,'Strategic Management',4),('BA',6,2,'International Business',3),('BA',6,3,'Management Information Systems',3),
    ('BA',7,1,'Digital Marketing',3),('BA',7,2,'Supply Chain Management',3),('BA',7,3,'Corporate Governance',3),
    ('BA',8,1,'Business Analytics',4),('BA',8,2,'Project Management',3),('BA',8,3,'Internship and Viva',6);

    INSERT INTO courses (course_code, course_name, credits, semester, department_id, description, active)
    SELECT c.code || c.sem || '0' || c.n, c.name, c.credits, c.sem, m.dept_id,
           c.name || ' - semester ' || c.sem || ' course of the ' || m.discipline || ' programme', true
    FROM cdef c JOIN dmap m ON m.code = c.code
    ON CONFLICT (course_code) DO NOTHING;

    -- ── Faculty: 6 per department; the existing four keep index 0 ───────────
    CREATE TEMP TABLE fidx (code TEXT, idx INT, faculty_id BIGINT) ON COMMIT DROP;
    INSERT INTO fidx
    SELECT m.code, 0, f.id FROM faculty f JOIN dmap m ON m.dept_id = f.department_id
    WHERE f.employee_id IN ('FAC001','FAC002','FAC003','FAC004');

    i := 0;
    FOR d IN SELECT * FROM dmap ORDER BY ord LOOP
        SELECT COUNT(*) INTO cnt FROM fidx WHERE code = d.code;
        FOR k IN cnt..5 LOOP
            v_first := f_first[1 + (i % 30)];
            v_last  := s_last[1 + ((i * 7 + 3) % 50)];
            v_email := lower(v_first || '.' || v_last) || '@university.edu';
            IF EXISTS (SELECT 1 FROM users WHERE email = v_email) THEN
                v_email := lower(v_first || '.' || v_last) || (i + 2) || '@university.edu';
            END IF;
            INSERT INTO users (first_name, last_name, email, password, phone, role, active, created_at)
            VALUES (v_first, v_last, v_email, fac_hash, '94' || lpad((10000000 + i * 7919 % 89999999)::TEXT, 8, '0'),
                    'FACULTY', true, now() - (interval '1 day' * (400 + i * 23)))
            RETURNING id INTO v_user;
            INSERT INTO faculty (user_id, employee_id, department_id, designation, qualification, experience, created_at)
            VALUES (v_user, 'FAC' || lpad((5 + i)::TEXT, 3, '0'), d.dept_id, designations[k + 1],
                    CASE WHEN k <= 2 THEN 'Ph.D. ' ELSE 'M.Tech ' END || d.discipline,
                    CASE WHEN k <= 1 THEN 16 + (i % 9) WHEN k <= 3 THEN 8 + (i % 6) ELSE 2 + (i % 6) END,
                    now() - (interval '1 day' * (400 + i * 23)))
            RETURNING id INTO v_fac;
            INSERT INTO fidx VALUES (d.code, k, v_fac);
            i := i + 1;
            n_fac := n_fac + 1;
        END LOOP;
    END LOOP;
    -- Business Administration teaches management, not engineering
    UPDATE faculty SET qualification = replace(replace(qualification, 'M.Tech', 'MBA'), 'Ph.D. Management', 'Ph.D. Management Studies')
    WHERE department_id = (SELECT dept_id FROM dmap WHERE code = 'BA') AND employee_id <> 'FAC004';

    -- ── Who teaches what (clash-free) ───────────────────────────────────────
    -- Running semesters are 1,3,5,7 (si = 0..3), sections A and B, 3 courses each.
    -- Index 0 (the demo faculty) teaches the semester-3 section-A courses; the others rotate.
    CREATE TEMP TABLE teach (code TEXT, si INT, sec INT, n INT, course_id BIGINT, faculty_id BIGINT) ON COMMIT DROP;
    FOR d IN SELECT * FROM dmap ORDER BY ord LOOP
        counter := 0;
        FOR si IN 0..3 LOOP
            FOR sec IN 0..1 LOOP
                FOR k IN 1..3 LOOP
                    IF si = 1 AND sec = 0 THEN
                        v_fac := (SELECT faculty_id FROM fidx WHERE code = d.code AND idx = 0);
                    ELSE
                        v_fac := (SELECT faculty_id FROM fidx WHERE code = d.code AND idx = 1 + (counter % 5));
                        counter := counter + 1;
                    END IF;
                    INSERT INTO teach
                    SELECT d.code, si, sec, k, c.id, v_fac FROM courses c
                    WHERE c.course_code = d.code || (2 * si + 1) || '0' || k;
                END LOOP;
            END LOOP;
        END LOOP;
    END LOOP;

    -- Replace the nine sample timetable slots with the generated, clash-free timetable
    DELETE FROM timetables t USING courses c, faculty f
    WHERE t.course_id = c.id AND t.faculty_id = f.id
      AND f.employee_id IN ('FAC001','FAC002','FAC003')
      AND c.course_code IN ('CS301','CS302','CS303','EC301','ME101');

    -- Slot j = (n-1)*3 + k (k = 0..2). Section A: day j mod 6; section B: shifted three days.
    -- Period = 2*si + j/6, so different semesters never share a period.
    INSERT INTO timetables (course_id, faculty_id, classroom, day, start_time, end_time, semester, section)
    SELECT t.course_id, t.faculty_id,
           t.code || '-' || (t.si + 1) || '0' || (t.sec + 1),
           (ARRAY['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'])[1 + ((j.j + 3 * t.sec) % 6)],
           make_time(h.hr, 0, 0), make_time(h.hr + 1, 0, 0),
           2 * t.si + 1, CASE t.sec WHEN 0 THEN 'A' ELSE 'B' END
    FROM teach t
    CROSS JOIN LATERAL (SELECT (t.n - 1) * 3 + g AS j FROM generate_series(0, 2) g) j
    CROSS JOIN LATERAL (SELECT 2 * t.si + j.j / 6 AS p) p
    CROSS JOIN LATERAL (SELECT CASE WHEN p.p < 4 THEN 9 + p.p ELSE 10 + p.p END AS hr) h;

    -- ── Students: 12 per section, 2 sections, 4 running semesters, 8 departments ─
    i := 0;
    FOR d IN SELECT * FROM dmap ORDER BY ord LOOP
        FOR si IN 0..3 LOOP
            FOR sec IN 0..1 LOOP
                FOR k IN 0..11 LOOP
                    v_first := s_first[1 + (i % 60)];
                    v_last  := s_last[1 + (((i / 60) + 7 * i) % 50)];
                    v_email := lower(v_first || '.' || v_last) || '@student.university.edu';
                    IF EXISTS (SELECT 1 FROM users WHERE email = v_email) THEN
                        v_email := lower(v_first || '.' || v_last) || (i + 1) || '@student.university.edu';
                    END IF;
                    INSERT INTO users (first_name, last_name, email, password, phone, role, active, created_at)
                    VALUES (v_first, v_last, v_email, stu_hash,
                            (ARRAY['98','97','96','95','91','88','79','70'])[1 + i % 8]
                                || lpad(((i * 104729 + 1234567) % 100000000)::TEXT, 8, '0'),
                            'STUDENT', true, make_date(ay - si, 7, 20) + (k * 2))
                    RETURNING id INTO v_user;
                    INSERT INTO students (user_id, roll_number, department_id, semester, section, admission_year,
                                          guardian_name, guardian_phone, created_at)
                    VALUES (v_user, d.code || (ay - si) || lpad((101 + sec * 12 + k)::TEXT, 3, '0'), d.dept_id,
                            2 * si + 1, CASE sec WHEN 0 THEN 'A' ELSE 'B' END, ay - si,
                            (ARRAY['Mr. ','Mrs. ','Dr. ','Mr. ','Mrs. '])[1 + i % 5] || f_first[1 + ((i * 11) % 30)] || ' ' || v_last,
                            (ARRAY['99','98','94','93','90'])[1 + i % 5] || lpad(((i * 7919 + 7654321) % 100000000)::TEXT, 8, '0'),
                            make_date(ay - si, 7, 20) + (k * 2));
                    i := i + 1;
                    n_stu := n_stu + 1;
                END LOOP;
            END LOOP;
        END LOOP;
    END LOOP;

    -- Per-student traits used below: diligence drives attendance, marks and timely payment
    CREATE TEMP TABLE trait ON COMMIT DROP AS
    SELECT s.id AS student_id, s.semester AS cur_sem, s.section, m.code, m.tuition,
           0.55 + random() * 0.42 AS diligence,
           random() AS r_hostel, random() AS r_pay
    FROM students s JOIN dmap m ON m.dept_id = s.department_id;
    -- The demo students: good attendance, varied fee situations
    UPDATE trait t SET diligence = v.dil, r_pay = v.pay
    FROM students s, (VALUES ('CS2024001', 0.86, 0.95), ('CS2024002', 0.93, 0.05), ('EC2024001', 0.80, 0.90),
                             ('CS2024003', 0.74, 0.70), ('ME2024001', 0.88, 0.40)) AS v(roll, dil, pay)
    WHERE s.id = t.student_id AND s.roll_number = v.roll;

    -- ── Course registrations (current semester, under the section's teacher) ─
    INSERT INTO student_courses (student_id, course_id, faculty_id)
    SELECT tr.student_id, t.course_id, t.faculty_id
    FROM trait tr
    JOIN teach t ON t.code = tr.code AND 2 * t.si + 1 = tr.cur_sem
                AND t.sec = CASE WHEN tr.section = 'B' THEN 1 ELSE 0 END
    ON CONFLICT (student_id, course_id) DO NOTHING;

    -- ── Attendance: every scheduled class from the start of semester to yesterday ─
    INSERT INTO attendance (student_id, faculty_id, course_id, attendance_date, status, created_at)
    SELECT sc.student_id, sc.faculty_id, sc.course_id, dt::DATE,
           CASE WHEN r.x < tr.diligence THEN 'PRESENT'
                WHEN r.x < tr.diligence + 0.05 THEN 'LATE'
                WHEN r.x < tr.diligence + 0.07 THEN 'EXCUSED'
                ELSE 'ABSENT' END,
           dt + time '17:30'
    FROM student_courses sc
    JOIN trait tr ON tr.student_id = sc.student_id
    JOIN timetables tt ON tt.course_id = sc.course_id AND tt.faculty_id = sc.faculty_id
                      AND tt.semester = tr.cur_sem AND tt.section = COALESCE(tr.section, 'A')
    CROSS JOIN LATERAL generate_series(sem_start, CURRENT_DATE - 1, interval '1 day') dt
    CROSS JOIN LATERAL (SELECT random() + 0 * sc.id + 0 * EXTRACT(DOY FROM dt) AS x) r
    WHERE trim(to_char(dt, 'FMDAY')) = tt.day
      AND to_char(dt, 'MM-DD') NOT IN ('08-15', '10-02', '11-08', '11-09', '12-25')
    ON CONFLICT (student_id, course_id, attendance_date) DO NOTHING;

    -- ── Results for every completed semester ────────────────────────────────
    INSERT INTO marks (student_id, course_id, internal_marks, external_marks, total_marks, grade, semester, exam_type, created_at)
    SELECT x.student_id, x.course_id, x.im, x.em, x.im + x.em,
           CASE WHEN (x.im + x.em) / 1.5 >= 90 THEN 'O'
                WHEN (x.im + x.em) / 1.5 >= 80 THEN 'A+'
                WHEN (x.im + x.em) / 1.5 >= 70 THEN 'A'
                WHEN (x.im + x.em) / 1.5 >= 60 THEN 'B+'
                WHEN (x.im + x.em) / 1.5 >= 50 THEN 'B'
                WHEN (x.im + x.em) / 1.5 >= 40 THEN 'C' ELSE 'F' END,
           x.sem, 'End Semester', x.published
    FROM (
        SELECT tr.student_id, c.id AS course_id, c.semester AS sem,
               round(LEAST(50, GREATEST(12, 50 * (tr.diligence + (random() - 0.45) * 0.30)))::NUMERIC, 0) AS im,
               round(LEAST(100, GREATEST(18, 100 * (tr.diligence - 0.04 + (random() - 0.5) * 0.36)))::NUMERIC, 0) AS em,
               (sem_start - (interval '6 months' * (tr.cur_sem - c.semester)) + interval '5 months 10 days') AS published
        FROM trait tr
        JOIN dmap m ON m.code = tr.code
        JOIN courses c ON c.department_id = m.dept_id AND c.semester < tr.cur_sem
    ) x
    ON CONFLICT (student_id, course_id) DO NOTHING;

    -- ── Assignments and submissions ─────────────────────────────────────────
    CREATE TEMP TABLE adef (n INT, title TEXT, descr TEXT, due_offset INT, max_marks INT) ON COMMIT DROP;
    INSERT INTO adef VALUES
        (1, 'Problem Set 1', 'Solve the problems from units 1 and 2. Show all steps and submit a single PDF.', -48, 20),
        (2, 'Case Study Report', 'Analyse the case discussed in class and write a 1500-word report with references.', -19, 25),
        (3, 'Mini Project', 'Build and document a small project applying the concepts from units 3 and 4. Include a short demo video link.', 9, 50),
        (4, 'Problem Set 2', 'Problems from units 4 and 5. Handwritten solutions scanned into one PDF are accepted.', 23, 20);

    INSERT INTO assignments (title, description, due_date, faculty_id, course_id, max_marks, active, created_at)
    SELECT c.course_code || ' - ' || a.title, a.descr, CURRENT_DATE + a.due_offset, x.faculty_id, x.course_id, a.max_marks, true,
           (CURRENT_DATE + a.due_offset - 21) + time '10:00'
    FROM (SELECT DISTINCT course_id, faculty_id FROM teach) x
    JOIN courses c ON c.id = x.course_id
    CROSS JOIN adef a;

    INSERT INTO submissions (assignment_id, student_id, submitted_date, file_path, file_name, marks, feedback, graded, created_at)
    SELECT a.id, sc.student_id, sub.at, NULL,
           c.course_code || '_' || replace(adef_title.t, ' ', '_') || '_' || s.roll_number || '.pdf',
           CASE WHEN a.due_date < CURRENT_DATE - 3 AND r.g < 0.9
                THEN round((a.max_marks * LEAST(1, GREATEST(0.35, tr.diligence + (random() - 0.4) * 0.3)))::NUMERIC, 1) END,
           CASE WHEN a.due_date < CURRENT_DATE - 3 AND r.g < 0.9
                THEN (ARRAY['Well structured and clearly explained.', 'Good work. Cite your sources next time.',
                            'Correct approach, but the conclusion needs more depth.', 'Excellent - one of the best submissions.',
                            'Some steps are missing in the derivations.', 'Neat presentation. Review question 3.'])[1 + floor(random() * 6)::INT] END,
           (a.due_date < CURRENT_DATE - 3 AND r.g < 0.9),
           sub.at
    FROM assignments a
    JOIN courses c ON c.id = a.course_id
    JOIN student_courses sc ON sc.course_id = a.course_id AND sc.faculty_id = a.faculty_id
    JOIN students s ON s.id = sc.student_id
    JOIN trait tr ON tr.student_id = sc.student_id
    CROSS JOIN LATERAL (SELECT split_part(a.title, ' - ', 2) AS t) adef_title
    CROSS JOIN LATERAL (SELECT random() + 0 * a.id + 0 * sc.student_id AS p, random() + 0 * a.id + 0 * sc.student_id AS g,
                               random() + 0 * a.id + 0 * sc.student_id AS l) r
    CROSS JOIN LATERAL (SELECT (a.due_date - (floor(r.l * 6)::INT) + (CASE WHEN r.l > 0.94 THEN 3 ELSE 0 END))
                                 + time '20:00' + (interval '1 minute' * floor(random() * 230)) AS at) sub
    WHERE (a.due_date < CURRENT_DATE AND r.p < tr.diligence + 0.08)
       OR (a.due_date >= CURRENT_DATE AND r.p < 0.28 AND sub.at < now())
    ON CONFLICT (assignment_id, student_id) DO NOTHING;

    -- ── Fees ────────────────────────────────────────────────────────────────
    -- The five sample tuition rows were dated a year back; regenerate them with the rest
    DELETE FROM fees f USING students s
    WHERE f.student_id = s.id AND f.fee_type = 'Tuition Fee'
      AND s.roll_number IN ('CS2024001','CS2024002','EC2024001','CS2024003','ME2024001')
      AND f.due_date IN (DATE '2025-07-31', DATE '2025-06-30');

    CREATE TEMP TABLE fgen ON COMMIT DROP AS
    SELECT tr.student_id, tr.cur_sem, k.sem, ft.fee_type, ft.amount,
           (sem_start - (interval '6 months' * (tr.cur_sem - k.sem)))::DATE AS sstart,
           ft.due_after, tr.r_pay, random() AS r1, random() AS r2, random() AS r3
    FROM trait tr
    CROSS JOIN LATERAL generate_series(1, tr.cur_sem) AS k(sem)
    CROSS JOIN LATERAL (VALUES
        ('Tuition Fee', tr.tuition, 30, true),
        ('Examination Fee', 2500, 105, true),
        ('Library & Lab Fee', 6500, 30, k.sem % 2 = 1),
        ('Hostel Fee', 52000, 30, k.sem % 2 = 1 AND tr.r_hostel < 0.42),
        ('Transport Fee', 18000, 30, k.sem % 2 = 1 AND tr.r_hostel BETWEEN 0.42 AND 0.66)
    ) AS ft(fee_type, amount, due_after, applies)
    WHERE ft.applies;

    INSERT INTO fees (student_id, semester, amount, paid_amount, due_date, payment_date, payment_status,
                      fee_type, transaction_id, remarks, created_at)
    SELECT g.student_id, g.sem, g.amount,
           CASE st.status WHEN 'PAID' THEN g.amount
                          WHEN 'PARTIAL' THEN round(g.amount * (0.4 + g.r3 * 0.3) / 1000) * 1000 END,
           due.d,
           CASE WHEN st.status IN ('PAID','PARTIAL')
                THEN LEAST(CURRENT_DATE - 1, due.d - floor(g.r2 * 26)::INT + CASE WHEN g.r2 > 0.92 THEN 34 ELSE 0 END) END,
           st.status, g.fee_type, NULL,
           CASE WHEN st.status = 'WAIVED' THEN 'Merit scholarship - fee waived'
                WHEN st.status = 'PARTIAL' THEN 'Instalment plan approved by the Accounts Office' END,
           (due.d - 30) + time '09:00'
    FROM fgen g
    CROSS JOIN LATERAL (SELECT CASE
            -- Current semester exam fee: payable now, due in three weeks
            WHEN g.sem = g.cur_sem AND g.fee_type = 'Examination Fee' THEN CURRENT_DATE + 21
            ELSE g.sstart + g.due_after END AS d) due
    CROSS JOIN LATERAL (SELECT CASE
            WHEN g.sem < g.cur_sem THEN
                CASE WHEN g.fee_type = 'Tuition Fee' AND g.r1 < 0.015 THEN 'WAIVED'
                     WHEN g.r1 > 0.985 THEN 'OVERDUE' ELSE 'PAID' END
            WHEN g.fee_type = 'Examination Fee' THEN
                CASE WHEN g.r_pay < 0.32 AND g.r1 < 0.8 THEN 'PAID' ELSE 'PENDING' END
            ELSE
                CASE WHEN g.r_pay < 0.66 THEN 'PAID'
                     WHEN g.r_pay < 0.78 THEN CASE WHEN g.amount >= 20000 THEN 'PARTIAL' ELSE 'PAID' END
                     ELSE 'OVERDUE' END
            END AS status) st
    WHERE NOT EXISTS (SELECT 1 FROM fees f WHERE f.student_id = g.student_id AND f.semester = g.sem
                                             AND f.fee_type = g.fee_type);

    -- ── Payment ledger for everything that was paid ─────────────────────────
    CREATE TEMP TABLE pgen ON COMMIT DROP AS
    SELECT f.id AS fee_id, f.student_id, f.paid_amount AS amount, f.payment_date,
           f.payment_date + time '09:30' + (interval '1 minute' * floor(random() * 690)) AS paid_at,
           random() AS rm, random() AS rf, random() AS rd
    FROM fees f
    WHERE f.payment_status IN ('PAID', 'PARTIAL') AND f.paid_amount > 0
      AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.fee_id = f.id);

    INSERT INTO payments (fee_id, student_id, amount, method, channel, status, transaction_ref, payer_detail, paid_at)
    SELECT p.fee_id, p.student_id, p.amount, mth.m,
           CASE WHEN mth.m IN ('UPI','CARD','NET_BANKING') THEN 'ONLINE' ELSE 'OFFICE' END,
           'SUCCESS',
           'UERP' || to_char(p.payment_date, 'YYMMDD') || lpad(p.fee_id::TEXT, 8, '0'),
           CASE mth.m
               WHEN 'UPI' THEN lower(u.first_name) || '.' || lower(left(u.last_name, 1)) || (10 + p.fee_id % 89) ||
                               (ARRAY['@okhdfcbank','@oksbi','@okicici','@okaxis','@ybl','@paytm'])[1 + floor(p.rd * 6)::INT]
               WHEN 'CARD' THEN (ARRAY['Visa','Mastercard','RuPay','Visa'])[1 + floor(p.rd * 4)::INT] || ' •••• ' ||
                                lpad(((p.fee_id * 7919) % 10000)::TEXT, 4, '0')
               WHEN 'NET_BANKING' THEN 'Net banking · ' || (ARRAY['State Bank of India','HDFC Bank','ICICI Bank','Axis Bank',
                                       'Kotak Mahindra Bank','Bank of Baroda'])[1 + floor(p.rd * 6)::INT]
               WHEN 'BANK_TRANSFER' THEN 'NEFT · ' || (ARRAY['SBIN','HDFC','ICIC','UTIB'])[1 + floor(p.rd * 4)::INT] ||
                                         '0' || lpad(((p.fee_id * 31) % 1000000)::TEXT, 6, '0')
               WHEN 'CHEQUE' THEN 'Cheque no. ' || lpad(((p.fee_id * 7) % 1000000)::TEXT, 6, '0')
               ELSE 'Accounts Office' END,
           p.paid_at
    FROM pgen p
    JOIN students s ON s.id = p.student_id
    JOIN users u ON u.id = s.user_id
    CROSS JOIN LATERAL (SELECT CASE
            WHEN p.rm < 0.46 THEN 'UPI' WHEN p.rm < 0.66 THEN 'CARD' WHEN p.rm < 0.80 THEN 'NET_BANKING'
            WHEN p.rm < 0.91 THEN 'CASH' WHEN p.rm < 0.97 THEN 'BANK_TRANSFER' ELSE 'CHEQUE' END AS m) mth;

    -- A few declined attempts before a successful online payment, as real gateways see
    INSERT INTO payments (fee_id, student_id, amount, method, channel, status, transaction_ref, payer_detail,
                          failure_reason, paid_at)
    SELECT p.fee_id, p.student_id, p.amount, p.method, 'ONLINE', 'FAILED',
           'UERP' || to_char(p.paid_at, 'YYMMDD') || '9' || lpad(p.fee_id::TEXT, 7, '0'),
           p.payer_detail,
           (ARRAY['Payment cancelled by the user', 'Card declined by the issuing bank',
                  'UPI request expired', 'Insufficient funds', 'Bank server timed out'])[1 + floor(random() * 5)::INT],
           p.paid_at - (interval '1 minute' * (3 + floor(random() * 40)))
    FROM payments p
    WHERE p.channel = 'ONLINE' AND p.status = 'SUCCESS' AND random() < 0.06;

    UPDATE fees f SET transaction_id = p.transaction_ref
    FROM payments p
    WHERE p.fee_id = f.id AND p.status = 'SUCCESS' AND f.transaction_id IS NULL;

    -- ── Library ─────────────────────────────────────────────────────────────
    INSERT INTO library_books (isbn, title, author, category, publisher, publish_year, total_copies, available_copies, availability)
    SELECT '978-81-' || lpad((20311 + b.n * 37)::TEXT, 5, '0') || '-' || lpad(((b.n * 13) % 100)::TEXT, 2, '0') || '-' || (b.n % 10),
           b.title, b.author, b.category, b.publisher, b.yr, b.copies, b.copies, true
    FROM (VALUES
        (1,'Artificial Intelligence: A Modern Approach','Stuart Russell, Peter Norvig','Computer Science','Pearson',2020,6),
        (2,'Operating System Concepts','Silberschatz, Galvin, Gagne','Computer Science','Wiley',2018,8),
        (3,'Computer Networking: A Top-Down Approach','James Kurose, Keith Ross','Networking','Pearson',2021,6),
        (4,'Compilers: Principles, Techniques and Tools','Aho, Lam, Sethi, Ullman','Computer Science','Pearson',2006,4),
        (5,'Structure and Interpretation of Computer Programs','Harold Abelson, Gerald Sussman','Computer Science','MIT Press',1996,3),
        (6,'The Pragmatic Programmer','Andrew Hunt, David Thomas','Software Engineering','Addison-Wesley',2019,5),
        (7,'Refactoring','Martin Fowler','Software Engineering','Addison-Wesley',2018,3),
        (8,'Effective Java','Joshua Bloch','Programming','Addison-Wesley',2018,6),
        (9,'Head First Java','Kathy Sierra, Bert Bates','Programming','O''Reilly',2005,7),
        (10,'Python Crash Course','Eric Matthes','Programming','No Starch Press',2019,8),
        (11,'Fluent Python','Luciano Ramalho','Programming','O''Reilly',2022,4),
        (12,'Pattern Recognition and Machine Learning','Christopher Bishop','Machine Learning','Springer',2006,3),
        (13,'Hands-On Machine Learning with Scikit-Learn, Keras and TensorFlow','Aurelien Geron','Machine Learning','O''Reilly',2022,6),
        (14,'Deep Learning','Ian Goodfellow, Yoshua Bengio, Aaron Courville','Machine Learning','MIT Press',2016,4),
        (15,'Designing Data-Intensive Applications','Martin Kleppmann','Database','O''Reilly',2017,5),
        (16,'Fundamentals of Database Systems','Ramez Elmasri, Shamkant Navathe','Database','Pearson',2016,6),
        (17,'Cryptography and Network Security','William Stallings','Networking','Pearson',2017,5),
        (18,'Discrete Mathematics and Its Applications','Kenneth Rosen','Mathematics','McGraw-Hill',2019,8),
        (19,'Higher Engineering Mathematics','B. S. Grewal','Mathematics','Khanna Publishers',2017,12),
        (20,'Advanced Engineering Mathematics','Erwin Kreyszig','Mathematics','Wiley',2011,10),
        (21,'Introduction to the Theory of Computation','Michael Sipser','Computer Science','Cengage',2012,4),
        (22,'Computer Organization and Design','David Patterson, John Hennessy','Computer Science','Morgan Kaufmann',2020,5),
        (23,'Let Us C','Yashavant Kanetkar','Programming','BPB Publications',2020,10),
        (24,'Software Engineering: A Practitioner''s Approach','Roger Pressman','Software Engineering','McGraw-Hill',2019,6),
        (25,'Cloud Computing: Concepts, Technology and Architecture','Thomas Erl','Computer Science','Pearson',2013,4),
        (26,'Microelectronic Circuits','Adel Sedra, Kenneth Smith','Electronics','Oxford University Press',2019,6),
        (27,'Electronic Devices and Circuit Theory','Robert Boylestad, Louis Nashelsky','Electronics','Pearson',2015,8),
        (28,'Signals and Systems','Alan Oppenheim, Alan Willsky','Electronics','Pearson',2015,6),
        (29,'Digital Design','M. Morris Mano, Michael Ciletti','Electronics','Pearson',2017,7),
        (30,'Communication Systems','Simon Haykin','Electronics','Wiley',2009,5),
        (31,'Digital Signal Processing','John Proakis, Dimitris Manolakis','Electronics','Pearson',2013,5),
        (32,'Microprocessor Architecture, Programming and Applications','Ramesh Gaonkar','Electronics','Penram',2013,6),
        (33,'CMOS VLSI Design','Neil Weste, David Harris','Electronics','Pearson',2015,3),
        (34,'Antenna Theory: Analysis and Design','Constantine Balanis','Electronics','Wiley',2016,3),
        (35,'Electrical Machinery','P. S. Bimbhra','Electrical','Khanna Publishers',2014,8),
        (36,'Power System Engineering','D. P. Kothari, I. J. Nagrath','Electrical','McGraw-Hill',2019,6),
        (37,'Power Electronics','Muhammad Rashid','Electrical','Pearson',2017,5),
        (38,'A Textbook of Electrical Technology','B. L. Theraja','Electrical','S. Chand',2015,10),
        (39,'Modern Control Engineering','Katsuhiko Ogata','Electrical','Pearson',2015,6),
        (40,'Electric Machinery Fundamentals','Stephen Chapman','Electrical','McGraw-Hill',2011,4),
        (41,'Engineering Mechanics: Statics','J. L. Meriam, L. G. Kraige','Mechanical','Wiley',2016,7),
        (42,'Thermodynamics: An Engineering Approach','Yunus Cengel, Michael Boles','Mechanical','McGraw-Hill',2019,8),
        (43,'Fluid Mechanics','Frank White','Mechanical','McGraw-Hill',2016,6),
        (44,'Strength of Materials','R. K. Bansal','Mechanical','Laxmi Publications',2018,10),
        (45,'Theory of Machines','S. S. Rattan','Mechanical','McGraw-Hill',2019,6),
        (46,'Shigley''s Mechanical Engineering Design','Richard Budynas, Keith Nisbett','Mechanical','McGraw-Hill',2020,5),
        (47,'Heat and Mass Transfer','Yunus Cengel, Afshin Ghajar','Mechanical','McGraw-Hill',2020,5),
        (48,'Manufacturing Engineering and Technology','Serope Kalpakjian, Steven Schmid','Mechanical','Pearson',2014,4),
        (49,'Automobile Engineering','Kirpal Singh','Mechanical','Standard Publishers',2017,5),
        (50,'Surveying Vol. 1','B. C. Punmia','Civil','Laxmi Publications',2016,8),
        (51,'Design of Reinforced Concrete Structures','N. Krishna Raju','Civil','CBS Publishers',2016,6),
        (52,'Soil Mechanics and Foundations','B. C. Punmia','Civil','Laxmi Publications',2017,7),
        (53,'Structural Analysis','R. C. Hibbeler','Civil','Pearson',2017,5),
        (54,'Concrete Technology','M. S. Shetty','Civil','S. Chand',2019,6),
        (55,'Environmental Engineering','Howard Peavy, Donald Rowe','Civil','McGraw-Hill',2017,4),
        (56,'Highway Engineering','S. K. Khanna, C. E. G. Justo','Civil','Nem Chand',2015,5),
        (57,'Molecular Biology of the Cell','Bruce Alberts','Biotechnology','Garland Science',2014,4),
        (58,'Lehninger Principles of Biochemistry','David Nelson, Michael Cox','Biotechnology','W. H. Freeman',2017,5),
        (59,'Microbiology: An Introduction','Gerard Tortora','Biotechnology','Pearson',2018,5),
        (60,'Kuby Immunology','Jenni Punt, Sharon Stranford','Biotechnology','W. H. Freeman',2018,3),
        (61,'Principles of Gene Manipulation and Genomics','Sandy Primrose, Richard Twyman','Biotechnology','Wiley',2013,3),
        (62,'Bioprocess Engineering: Basic Concepts','Michael Shuler, Fikret Kargi','Biotechnology','Pearson',2017,4),
        (63,'Bioinformatics: Sequence and Genome Analysis','David Mount','Biotechnology','CSHL Press',2004,3),
        (64,'Principles of Marketing','Philip Kotler, Gary Armstrong','Management','Pearson',2020,8),
        (65,'Organizational Behavior','Stephen Robbins, Timothy Judge','Management','Pearson',2019,7),
        (66,'Financial Management: Theory and Practice','Prasanna Chandra','Management','McGraw-Hill',2019,6),
        (67,'Human Resource Management','Gary Dessler','Management','Pearson',2020,6),
        (68,'Good to Great','Jim Collins','Management','HarperBusiness',2001,4),
        (69,'The Lean Startup','Eric Ries','Management','Crown Business',2011,5),
        (70,'Thinking, Fast and Slow','Daniel Kahneman','Management','Farrar, Straus and Giroux',2011,4),
        (71,'Zero to One','Peter Thiel, Blake Masters','Management','Crown Business',2014,4),
        (72,'Competitive Strategy','Michael Porter','Management','Free Press',1998,3),
        (73,'Operations Management','William Stevenson','Management','McGraw-Hill',2018,5),
        (74,'Business Statistics','Ken Black','Management','Wiley',2019,5),
        (75,'Wings of Fire','A. P. J. Abdul Kalam','General','Universities Press',1999,6),
        (76,'Sapiens: A Brief History of Humankind','Yuval Noah Harari','General','Harper',2015,5),
        (77,'Atomic Habits','James Clear','General','Avery',2018,6),
        (78,'The Discovery of India','Jawaharlal Nehru','General','Penguin',2008,3),
        (79,'A Brief History of Time','Stephen Hawking','Science','Bantam',1998,4),
        (80,'Concepts of Physics Vol. 1','H. C. Verma','Science','Bharati Bhawan',2017,8),
        (81,'Engineering Chemistry','Jain and Jain','Science','Dhanpat Rai',2015,8),
        (82,'Engineering Drawing','N. D. Bhatt','Mechanical','Charotar',2014,9),
        (83,'Data Structures Through C','Yashavant Kanetkar','Programming','BPB Publications',2019,7),
        (84,'Java: The Complete Reference','Herbert Schildt','Programming','McGraw-Hill',2021,8),
        (85,'Eloquent JavaScript','Marijn Haverbeke','Web Development','No Starch Press',2018,4),
        (86,'Learning React','Alex Banks, Eve Porcello','Web Development','O''Reilly',2020,4),
        (87,'Spring in Action','Craig Walls','Web Development','Manning',2022,4),
        (88,'Kubernetes Up and Running','Brendan Burns, Joe Beda, Kelsey Hightower','Computer Science','O''Reilly',2019,3),
        (89,'Site Reliability Engineering','Betsy Beyer, Chris Jones','Computer Science','O''Reilly',2016,3),
        (90,'Speech and Language Processing','Daniel Jurafsky, James Martin','Machine Learning','Pearson',2008,3),
        (91,'Mastering Bitcoin','Andreas Antonopoulos','Computer Science','O''Reilly',2017,3),
        (92,'Internet of Things: A Hands-On Approach','Arshdeep Bahga, Vijay Madisetti','Electronics','Universities Press',2015,5),
        (93,'Renewable Energy Resources','John Twidell, Tony Weir','Electrical','Routledge',2015,4),
        (94,'Introduction to Robotics: Mechanics and Control','John Craig','Mechanical','Pearson',2017,4),
        (95,'Finite Element Method','J. N. Reddy','Mechanical','McGraw-Hill',2005,3),
        (96,'Probability and Statistics for Engineers','Richard Johnson','Mathematics','Pearson',2017,6),
        (97,'Linear Algebra and Its Applications','Gilbert Strang','Mathematics','Cengage',2005,5),
        (98,'Numerical Methods for Engineers','Steven Chapra, Raymond Canale','Mathematics','McGraw-Hill',2014,5),
        (99,'Digital Marketing','Seema Gupta','Management','McGraw-Hill',2020,5),
        (100,'Supply Chain Management','Sunil Chopra, Peter Meindl','Management','Pearson',2018,4)
    ) AS b(n, title, author, category, publisher, yr, copies)
    ON CONFLICT (isbn) DO NOTHING;

    -- Circulation history: returned loans (some late, with fines) and current loans (some overdue)
    INSERT INTO book_issues (student_id, book_id, issue_date, due_date, return_date, fine_amount, returned, created_at)
    SELECT x.student_id, x.book_id, x.issued, x.issued + 14,
           CASE WHEN x.returned THEN x.issued + x.kept END,
           CASE WHEN x.returned AND x.kept > 14 THEN (x.kept - 14) * 5.0 ELSE 0 END,
           x.returned, x.issued + time '11:00'
    FROM (
        SELECT tr.student_id,
               (SELECT id FROM library_books ORDER BY random() + tr.student_id * 0 LIMIT 1) AS book_id,
               (CURRENT_DATE - (5 + floor(random() * 120))::INT) AS issued,
               (CASE WHEN random() < 0.85 THEN 4 + floor(random() * 10) ELSE 15 + floor(random() * 12) END)::INT AS kept,
               random() AS r
        , true AS returned
        FROM trait tr, generate_series(1, 2) g
        WHERE random() < 0.42
    ) x
    WHERE x.issued + x.kept < CURRENT_DATE;

    INSERT INTO book_issues (student_id, book_id, issue_date, due_date, return_date, fine_amount, returned, created_at)
    SELECT tr.student_id, b.id, iss.d, iss.d + 14, NULL, 0, false, iss.d + time '12:00'
    FROM trait tr
    CROSS JOIN LATERAL (SELECT id FROM library_books ORDER BY random() + tr.student_id * 0 LIMIT 1) b
    CROSS JOIN LATERAL (SELECT CURRENT_DATE - floor(random() * 24 + 0 * tr.student_id)::INT AS d) iss
    WHERE random() < 0.20;

    -- Copies on the shelf = total minus copies currently on loan
    UPDATE library_books lb
    SET total_copies = GREATEST(lb.total_copies, COALESCE(a.on_loan, 0) + 1),
        available_copies = GREATEST(lb.total_copies, COALESCE(a.on_loan, 0) + 1) - COALESCE(a.on_loan, 0),
        availability = (GREATEST(lb.total_copies, COALESCE(a.on_loan, 0) + 1) - COALESCE(a.on_loan, 0)) > 0
    FROM (SELECT book_id, COUNT(*) AS on_loan FROM book_issues WHERE NOT returned GROUP BY book_id) a
    WHERE a.book_id = lb.id;

    -- ── Notices ─────────────────────────────────────────────────────────────
    INSERT INTO notifications (title, message, target_role, active, important, created_at)
    SELECT v.title, v.message, v.target_role, true, v.important, now() - (interval '1 day' * v.days_ago)
    FROM (VALUES
        ('End-semester examination timetable published',
         'The end-semester examination timetable is now available on the portal. Examinations begin on ' ||
         to_char(CURRENT_DATE + 24, 'DD Mon YYYY') || '. Hall tickets will be issued only to students with no fee dues.',
         'STUDENT', true, 1),
        ('Examination fee payment window open',
         'Pay the examination fee online from the Fee Statement page by ' || to_char(CURRENT_DATE + 21, 'DD Mon YYYY') ||
         '. UPI, cards and net banking are accepted and the receipt is generated instantly.', 'STUDENT', true, 2),
        ('Internal marks submission deadline',
         'Faculty members are requested to enter internal assessment marks for all running courses before ' ||
         to_char(CURRENT_DATE + 10, 'DD Mon YYYY') || '.', 'FACULTY', true, 2),
        ('Tech Fest 2026 - registrations open',
         'Register your teams for hackathons, robotics and paper presentations. Last date for registration is ' ||
         to_char(CURRENT_DATE + 12, 'DD Mon YYYY') || '.', NULL, false, 4),
        ('Campus placement drive: TCS, Infosys and Wipro',
         'Final-year students eligible for placement must register with the Training and Placement Cell by ' ||
         to_char(CURRENT_DATE + 6, 'DD Mon YYYY') || '. Carry two copies of your resume.', 'STUDENT', true, 5),
        ('Library extended hours during examinations',
         'The central library will remain open from 8:00 AM to 10:00 PM, including Sundays, until the examinations end.',
         NULL, false, 6),
        ('Minimum attendance requirement',
         'Students with less than 75% attendance in any course will not be permitted to write the end-semester examination.',
         'STUDENT', true, 9),
        ('Faculty development programme on outcome-based education',
         'A three-day FDP on outcome-based education and NBA accreditation will be held in the Seminar Hall next week.',
         'FACULTY', false, 11),
        ('Hostel fee instalment reminder',
         'Students who opted for the instalment plan must pay the second instalment of the hostel fee before the end of this month.',
         'STUDENT', false, 14),
        ('Guest lecture: careers in artificial intelligence',
         'An industry expert will deliver a guest lecture on careers in AI and data science in the main auditorium at 3:00 PM on Friday.',
         NULL, false, 17),
        ('Anti-ragging committee helpline',
         'The anti-ragging helpline is available round the clock. Report any incident confidentially to the committee.',
         NULL, false, 23),
        ('Mid-semester feedback on teaching',
         'Please complete the anonymous mid-semester course feedback form. Your responses help us improve teaching quality.',
         'STUDENT', false, 31),
        ('Research grant proposals invited',
         'Faculty members may submit proposals for the university seed-money research grant. Up to Rs. 5 lakh per project.',
         'FACULTY', false, 36),
        ('Sports week schedule',
         'Inter-department sports week begins next Monday. Cricket, football, basketball, badminton and athletics trials are open.',
         NULL, false, 44),
        ('Blood donation camp',
         'The NSS unit is organising a blood donation camp in collaboration with the district hospital on Saturday.',
         NULL, false, 52),
        ('Scholarship applications - National Scholarship Portal',
         'Eligible students should apply for post-matric scholarships on the National Scholarship Portal before the deadline.',
         'STUDENT', true, 60),
        ('Fee payment reminder for the current semester',
         'Tuition, library and hostel fees for the current semester were due on ' || to_char(sem_start + 30, 'DD Mon YYYY') ||
         '. Clear any outstanding balance to avoid late fees.', 'STUDENT', true, 70),
        ('Academic calendar for the odd semester',
         'The academic calendar for the odd semester has been published. Classes commence on ' || to_char(sem_start, 'DD Mon YYYY') || '.',
         NULL, false, 128)
    ) AS v(title, message, target_role, important, days_ago)
    WHERE NOT EXISTS (SELECT 1 FROM notifications n WHERE n.title = v.title);

    -- The six notices from sample_data.sql belong to the start of the year, not today
    UPDATE notifications SET created_at = now() - (interval '1 day' * (150 + id * 3))
    WHERE title IN ('Welcome to University ERP', 'Semester Registration Open', 'Faculty Meeting',
                    'Exam Schedule Released', 'Library Fine Notice', 'New Course Material');

    RAISE NOTICE 'Demo data created: % faculty, % students', n_fac, n_stu;
END $$;

-- Mark unpaid fees whose due date has passed (the application also does this daily)
UPDATE fees SET payment_status = 'OVERDUE' WHERE payment_status = 'PENDING' AND due_date < CURRENT_DATE;
