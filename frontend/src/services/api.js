import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor – attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

export const clearSession = () => {
  localStorage.removeItem('erp_token')
  localStorage.removeItem('erp_refresh_token')
  localStorage.removeItem('erp_user')
  delete api.defaults.headers.common['Authorization']
}

// One refresh at a time: concurrent 401s all wait for the same refresh request
let refreshPromise = null

const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem('erp_refresh_token')
  if (!refreshToken) throw new Error('No refresh token')
  const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
  const { accessToken, refreshToken: rotated } = data.data
  localStorage.setItem('erp_token', accessToken)
  if (rotated) localStorage.setItem('erp_refresh_token', rotated)
  api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
  return accessToken
}

// Response interceptor – handle 401 / token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.startsWith('/auth/')
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true
      try {
        refreshPromise = refreshPromise || refreshAccessToken().finally(() => { refreshPromise = null })
        const newToken = await refreshPromise
        original.headers['Authorization'] = `Bearer ${newToken}`
        return api(original)
      } catch {
        clearSession()
        if (window.location.pathname !== '/login') window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export default api

// ── Resource helpers ─────────────────────────────────────────────────────────

export const authAPI = {
  login:   (d) => api.post('/auth/login', d),
  register:(d) => api.post('/auth/register', d),
}

export const usersAPI = {
  getMe:          ()  => api.get('/users/me'),
  updateMe:       (d) => api.put('/users/me', d),
  changePassword: (d) => api.put('/users/me/password', d),
}

export const studentsAPI = {
  getAll:   (params) => api.get('/students', { params }),
  getMe:    ()       => api.get('/students/me'),
  getById:  (id)     => api.get(`/students/${id}`),
  getByUser:(uid)    => api.get(`/students/by-user/${uid}`),
  getByCourse:(cid)  => api.get(`/students/by-course/${cid}`),
  create:   (d)      => api.post('/students', d),
  update:   (id, d)  => api.put(`/students/${id}`, d),
  delete:   (id)     => api.delete(`/students/${id}`),
}

export const facultyAPI = {
  getAll:   (params) => api.get('/faculty', { params }),
  getById:  (id)     => api.get(`/faculty/${id}`),
  getByUser:(uid)    => api.get(`/faculty/by-user/${uid}`),
  create:   (d)      => api.post('/faculty', d),
  update:   (id, d)  => api.put(`/faculty/${id}`, d),
  delete:   (id)     => api.delete(`/faculty/${id}`),
}

export const departmentsAPI = {
  getAll:    (params) => api.get('/departments', { params }),
  getAllList: ()       => api.get('/departments/all'),
  getById:   (id)     => api.get(`/departments/${id}`),
  create:    (d)      => api.post('/departments', d),
  update:    (id, d)  => api.put(`/departments/${id}`, d),
  delete:    (id)     => api.delete(`/departments/${id}`),
}

export const coursesAPI = {
  getAll:        (params) => api.get('/courses', { params }),
  getBySemester: (sem)    => api.get(`/courses/by-semester/${sem}`),
  getMy:         ()       => api.get('/courses/faculty/my'),
  getById:       (id)     => api.get(`/courses/${id}`),
  create:        (d)      => api.post('/courses', d),
  update:        (id, d)  => api.put(`/courses/${id}`, d),
  delete:        (id)     => api.delete(`/courses/${id}`),
}

export const attendanceAPI = {
  mark:           (d)             => api.post('/attendance', d),
  getByStudent:   (sid)           => api.get(`/attendance/student/${sid}`),
  getByCourse:    (sid, cid)      => api.get(`/attendance/student/${sid}/course/${cid}`),
  getPercentage:  (sid, cid)      => api.get(`/attendance/percentage/student/${sid}/course/${cid}`),
  getFacultyToday:()              => api.get('/attendance/faculty/today'),
  getFacultyByDate:(date)         => api.get('/attendance/faculty/date', { params: { date } }),
  getByCourseAndDate:(cid, date)  => api.get(`/attendance/course/${cid}`, { params: { date } }),
}

export const marksAPI = {
  create:             (d)        => api.post('/marks', d),
  getByStudent:       (sid)      => api.get(`/marks/student/${sid}`),
  getByStudentSemester:(sid, sem) => api.get(`/marks/student/${sid}/semester/${sem}`),
  getByCourse:        (cid, p)   => api.get(`/marks/course/${cid}`, { params: p }),
  update:             (id, d)    => api.put(`/marks/${id}`, d),
  delete:             (id)       => api.delete(`/marks/${id}`),
}

export const assignmentsAPI = {
  getAll:     (params) => api.get('/assignments', { params }),
  getMy:      (params) => api.get('/assignments/my', { params }),
  getStudentMy:()      => api.get('/assignments/student/my'),
  getByCourse:(cid, p) => api.get(`/assignments/course/${cid}`, { params: p }),
  getUpcoming:()       => api.get('/assignments/upcoming'),
  getById:    (id)     => api.get(`/assignments/${id}`),
  create:     (d)      => api.post('/assignments', d),
  update:     (id, d)  => api.put(`/assignments/${id}`, d),
  delete:     (id)     => api.delete(`/assignments/${id}`),
}

export const feesAPI = {
  getAll:      (params) => api.get('/fees', { params }),
  getByStudent:(sid)    => api.get(`/fees/student/${sid}`),
  getMy:       ()       => api.get('/fees/my'),
  getById:     (id)     => api.get(`/fees/${id}`),
  create:      (d)      => api.post('/fees', d),
  update:      (id, d)  => api.put(`/fees/${id}`, d),
  markPaid:    (id, txn, method) => api.patch(`/fees/${id}/pay`, null, { params: { transactionId: txn, method } }),
  delete:      (id)     => api.delete(`/fees/${id}`),
}

export const paymentsAPI = {
  payOnline: (feeId, d) => api.post(`/payments/fees/${feeId}/online`, d),
  getAll:    (params)   => api.get('/payments', { params }),
  getMy:     ()         => api.get('/payments/my'),
  getByFee:  (feeId)    => api.get(`/payments/fee/${feeId}`),
  getById:   (id)       => api.get(`/payments/${id}`),
  summary:   ()         => api.get('/payments/summary'),
  banks:     ()         => api.get('/payments/banks'),
}

export const timetableAPI = {
  getAll:            ()        => api.get('/timetables'),
  getMy:             ()        => api.get('/timetables/faculty/my'),
  getMyToday:        ()        => api.get('/timetables/faculty/my/today'),
  getBySemSection:   (sem, sec) => api.get(`/timetables/semester/${sem}/section/${sec}`),
  getByDay:          (day)     => api.get(`/timetables/day/${day}`),
  getById:           (id)      => api.get(`/timetables/${id}`),
  create:            (d)       => api.post('/timetables', d),
  update:            (id, d)   => api.put(`/timetables/${id}`, d),
  delete:            (id)      => api.delete(`/timetables/${id}`),
}

export const libraryAPI = {
  getBooks:        (params) => api.get('/library/books', { params }),
  getBookById:     (id)     => api.get(`/library/books/${id}`),
  addBook:         (d)      => api.post('/library/books', d),
  updateBook:      (id, d)  => api.put(`/library/books/${id}`, d),
  deleteBook:      (id)     => api.delete(`/library/books/${id}`),
  issueBook:       (sid, bid) => api.post('/library/issue', null, { params: { studentId: sid, bookId: bid } }),
  returnBook:      (iid)    => api.patch(`/library/return/${iid}`),
  getStudentIssues:(sid)    => api.get(`/library/issues/student/${sid}`),
  getActiveIssues: (p)      => api.get('/library/issues/active', { params: p }),
}

export const notificationsAPI = {
  getAll:     (params) => api.get('/notifications', { params }),
  getMy:      (params) => api.get('/notifications/my', { params }),
  getById:    (id)     => api.get(`/notifications/${id}`),
  create:     (d)      => api.post('/notifications', d),
  update:     (id, d)  => api.put(`/notifications/${id}`, d),
  delete:     (id)     => api.delete(`/notifications/${id}`),
  markRead:   (id)     => api.post(`/notifications/read/${id}`),
  markAllRead:()       => api.post('/notifications/read/all'),
  getReadIds: ()       => api.get('/notifications/read-ids'),
  getUnreadCount: ()   => api.get('/notifications/unread-count'),
}

export const dashboardAPI = {
  getAdmin: () => api.get('/dashboard/admin'),
}

export const studentCoursesAPI = {
  register: (d) => api.post('/student-courses/register', d),
  getMy: () => api.get('/student-courses/my'),
  deregister: (cid) => api.delete(`/student-courses/deregister/${cid}`),
}

export const submissionsAPI = {
  submit: (d) => api.post('/submissions', d),
  getMy: () => api.get('/submissions/my'),
  getSubmission: (aid, sid) => api.get(`/submissions/assignment/${aid}/student/${sid}`),
  getByAssignment: (aid) => api.get(`/submissions/assignment/${aid}`),
  grade: (id, marks, feedback) => api.patch(`/submissions/${id}/grade`, null, { params: { marks, feedback } }),
}
