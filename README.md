# University ERP System

A complete, production-ready **University Enterprise Resource Planning (ERP) system** built with **Spring Boot 3 (Java 17)** on the backend and **React 19 + Vite + Material UI** on the frontend.

The system provides secure, role-based access for **Admins**, **Faculty**, and **Students**, covering student records, attendance, timetables, examinations, fee management, library services, assignments, and real-time analytics dashboards.

---

## ✨ Features

- 🔐 JWT-based authentication with refresh tokens & role-based authorization (Admin / Faculty / Student)
- 🎓 Student & Faculty management with department/course assignment
- 🏫 Department & Course management
- ✅ Attendance marking, tracking, and percentage calculation
- 📅 Timetable scheduling (per day, faculty, semester & section)
- 📝 Marks entry (internal/external) with automatic grade calculation
- 📚 Assignment creation, submission & tracking
- 💰 Fee management with payment status tracking
- 📖 Library management (catalogue, issue/return, fine calculation)
- 🔔 Role-targeted notification broadcasting
- 📊 Real-time analytics dashboard with charts (Chart.js)
- 🎨 Premium, minimal, enterprise-grade UI design (inspired by Canvas LMS, Stripe Dashboard, Linear, Notion)
- 📱 Fully responsive design
- 🌗 Clean Material UI design system

---

## 🛠 Technology Stack

### Backend
| Technology | Purpose |
|---|---|
| Java 17 | Language |
| Spring Boot 3.2 | Application framework |
| Spring Security + JWT | Authentication & Authorization |
| Spring Data JPA | ORM / Persistence |
| PostgreSQL | Database |
| Maven | Build tool |
| Lombok | Boilerplate reduction |
| MapStruct | Object mapping (available, services use manual mapping for clarity) |
| SpringDoc OpenAPI | API documentation (Swagger UI) |

### Frontend
| Technology | Purpose |
|---|---|
| React 19 | UI library |
| Vite | Build tool & dev server |
| Material UI (MUI) v5 | Component library |
| React Router v6 | Routing |
| Axios | HTTP client |
| React Context API | State management |
| React Hook Form | Form handling |
| Chart.js + react-chartjs-2 | Data visualization |
| Framer Motion | Animations |
| Lucide React | Icons |
| React Hot Toast | Notifications |

---

## 📁 Project Structure

```
University-ERP-System/
├── backend/
│   ├── src/main/java/com/university/erp/
│   │   ├── controller/        # REST controllers
│   │   ├── service/impl/      # Business logic
│   │   ├── repository/        # Spring Data JPA repositories
│   │   ├── entity/             # JPA entities
│   │   │   └── enums/          # Role, Day, AttendanceStatus, PaymentStatus
│   │   ├── dto/
│   │   │   ├── request/        # Request DTOs
│   │   │   └── response/       # Response DTOs
│   │   ├── security/           # JWT filter, JwtService, UserDetailsService
│   │   ├── config/              # SecurityConfig, OpenApiConfig
│   │   └── exception/           # GlobalExceptionHandler, custom exceptions
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   ├── schema.sql           # Database schema (DDL)
│   │   └── sample_data.sql      # Seed data
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # StatCard, DataTable, PageHeader
│   │   │   └── layout/          # Layout, navConfig
│   │   ├── pages/
│   │   │   ├── auth/            # LoginPage, RegisterPage
│   │   │   ├── admin/           # 9 admin pages
│   │   │   ├── faculty/         # 5 faculty pages
│   │   │   ├── student/         # 8 student pages
│   │   │   └── shared/          # ProfilePage, NotFoundPage
│   │   ├── context/             # AuthContext
│   │   ├── services/            # api.js (Axios instance + endpoints)
│   │   ├── theme/                # MUI theme.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Java 17+**
- **Maven 3.8+**
- **Node.js 18+** and npm
- **PostgreSQL 14+**

### 1. Database Setup

Create the database:

```sql
CREATE DATABASE university_erp;
```

Run the schema and seed data (in order):

```bash
psql -U postgres -d university_erp -f backend/src/main/resources/schema.sql
psql -U postgres -d university_erp -f backend/src/main/resources/sample_data.sql
```

> Update `backend/src/main/resources/application.properties` with your PostgreSQL credentials if they differ from the defaults (`postgres` / `postgres`).

### 2. Backend Setup

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

The backend will start on **http://localhost:8080/api**

Swagger UI is available at: **http://localhost:8080/api/swagger-ui.html**

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on **http://localhost:5173**

---

## 🔑 Demo Credentials

After running `sample_data.sql`, you can log in with:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@university.edu` | `Admin@123` |
| Faculty | `rajesh.kumar@university.edu` | `Admin@123` |
| Student | `arjun.singh@student.university.edu` | `Admin@123` |

> All seeded accounts share the same password hash for `Admin@123` for convenience in this sample dataset. Change passwords via the API/profile screen before using in any real environment.

---

## 📡 Key REST API Endpoints

All endpoints are prefixed with `/api`.

### Authentication
```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
```

### Students / Faculty / Departments / Courses
```
GET    /students | POST /students | GET /students/{id} | PUT /students/{id} | DELETE /students/{id}
GET    /faculty   | POST /faculty   | GET /faculty/{id}   | PUT /faculty/{id}   | DELETE /faculty/{id}
GET    /departments | POST /departments | ...
GET    /courses     | POST /courses     | ...
```

### Attendance / Marks / Assignments
```
POST   /attendance                                  # Mark attendance (bulk)
GET    /attendance/student/{studentId}
GET    /attendance/percentage/student/{id}/course/{id}

POST   /marks
GET    /marks/student/{studentId}

POST   /assignments
GET    /assignments/my  (faculty)
GET    /assignments/upcoming
```

### Fees / Library / Notifications / Dashboard
```
GET    /fees | POST /fees | PATCH /fees/{id}/pay

GET    /library/books | POST /library/books
POST   /library/issue?studentId=&bookId=
PATCH  /library/return/{issueId}

GET    /notifications/my
POST   /notifications

GET    /dashboard/admin
```

Full interactive documentation is available via Swagger UI once the backend is running.

---

## 🔒 Security Notes

- Passwords are hashed using **BCrypt**.
- JWT access tokens expire in 24h; refresh tokens in 7 days (configurable in `application.properties`).
- All endpoints are protected by role (`ADMIN`, `FACULTY`, `STUDENT`) using Spring Security's method-level `@PreAuthorize`.
- CORS is configured to allow the Vite dev server origin by default — update `app.cors.allowed-origins` for production.

---

## 🎨 Design System

The frontend follows a consistent, premium design language:

- **Primary**: `#2563EB` · **Secondary**: `#4F46E5` · **Accent**: `#14B8A6`
- **Success**: `#10B981` · **Warning**: `#F59E0B` · **Danger**: `#EF4444`
- **Typography**: Inter, with clear hierarchy
- **Cards**: 20px rounded corners, soft shadows, generous whitespace
- **Tables**: Sticky headers, status chips, search & pagination
- **Auth page**: Glassmorphism split-screen design with floating animated cards

---

## 📜 License

This project was generated as a complete reference implementation for educational/demo purposes.
