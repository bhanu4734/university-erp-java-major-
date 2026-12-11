import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Grid, Card, Typography, Chip, CircularProgress, Button } from '@mui/material'
import { IndianRupee, BookOpen, Bell, BarChart3, FileText, Award, CreditCard } from 'lucide-react'
import { gpaSummary } from '../../utils/grades'
import { Line } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { studentsAPI, marksAPI, feesAPI,
  libraryAPI, notificationsAPI, assignmentsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency, formatDate } from '../../utils/helpers'

Chart.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [studentInfo, setStudentInfo] = useState(null)
  const [fees, setFees]               = useState([])
  const [books, setBooks]             = useState([])
  const [totalFine, setTotalFine]     = useState(0)
  const [notifications, setNotifications] = useState([])
  const [marks, setMarks]             = useState([])
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    Promise.all([
      studentsAPI.getMe().catch(() => null),
      notificationsAPI.getMy({ size: 5 }).catch(() => null),
      assignmentsAPI.getUpcoming().catch(() => null),
    ]).then(([student, notifs, asgn]) => {
      const s = student?.data?.data
      setStudentInfo(s)
      setNotifications(notifs?.data?.data?.content || [])
      setAssignments(asgn?.data?.data || [])
      if (!s?.id) return
      return Promise.all([
          feesAPI.getMy().catch(() => null),
          libraryAPI.getStudentIssues(s.id).catch(() => null),
          marksAPI.getByStudent(s.id).catch(() => null),
        ]).then(([f, lib, m]) => {
          setFees(f?.data?.data || [])
          const list = lib?.data?.data || []
          setBooks(list.filter(b => !b.returned))
          setTotalFine(list.reduce((sum, b) => sum + (b.fineAmount || 0), 0))
          setMarks(m?.data?.data || [])
        })
    }).finally(() => setLoading(false))
  }, [])

  // Outstanding fee amount (unpaid + remainder of part payments)
  const dueAmount = fees.reduce((sum, f) => {
    if (f.paymentStatus === 'PENDING' || f.paymentStatus === 'OVERDUE') return sum + (f.amount || 0)
    if (f.paymentStatus === 'PARTIAL') return sum + Math.max((f.amount || 0) - (f.paidAmount || 0), 0)
    return sum
  }, 0)
  // Average score as a percentage of the 150-mark total
  const avgMarks = marks.length
    ? `${(marks.reduce((s, m) => s + (m.totalMarks || 0), 0) / marks.length / 150 * 100).toFixed(1)}%`
    : '—'
  const { cgpa } = gpaSummary(marks)
  const overdueCount = fees.filter(f => f.paymentStatus === 'OVERDUE').length

  const marksChartData = {
    labels: marks.slice(-6).map(m => m.courseCode || m.courseName?.substring(0,6)),
    datasets: [{
      data: marks.slice(-6).map(m => m.totalMarks || 0),
      fill: true,
      borderColor: '#2563EB',
      backgroundColor: 'rgba(37,99,235,0.06)',
      tension: 0.4,
      borderWidth: 2,
      pointRadius: 4,
      pointBackgroundColor: '#2563EB',
    }]
  }

  return (
    <Box className="page-fade-in">
      <PageHeader
        title={`Hi, ${user?.firstName}! 👋`}
        subtitle={studentInfo
          ? `${studentInfo.rollNumber} • ${studentInfo.departmentName} • Sem ${studentInfo.semester}`
          : 'Welcome to your student portal'}
      />

      {!loading && dueAmount > 0 && (
        <Card sx={{ mb: 3, p: 2.25, borderRadius: '16px', display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',
          border: `1px solid ${overdueCount ? '#FECACA' : '#C7D2FE'}`,
          background: overdueCount ? 'linear-gradient(90deg,#FEF2F2,#FFF)' : 'linear-gradient(90deg,#EEF2FF,#FFF)',
          boxShadow: 'none' }}>
          <Box sx={{ width: 42, height: 42, borderRadius: '12px', display: 'grid', placeItems: 'center',
            bgcolor: overdueCount ? '#FEE2E2' : '#E0E7FF', color: overdueCount ? '#DC2626' : '#4F46E5' }}>
            <CreditCard size={20} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 200 }}>
            <Typography sx={{ fontWeight: 700 }}>
              {formatCurrency(dueAmount)} in fees {overdueCount ? `· ${overdueCount} overdue` : 'due'}
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: '#64748B' }}>
              Pay online in under a minute with UPI, card or net banking. You get the receipt immediately.
            </Typography>
          </Box>
          <Button variant="contained" onClick={() => navigate('/student/fees')} sx={{ borderRadius: '10px' }}>Pay now</Button>
        </Card>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { title: 'CGPA', value: cgpa != null ? cgpa.toFixed(2) : '—', subtitle: marks.length ? `Avg score ${avgMarks}` : 'No results yet',
            icon: Award, color: '#2563EB', bgColor: '#DBEAFE' },
          { title: 'Fees Due', value: formatCurrency(dueAmount), icon: IndianRupee, color: dueAmount > 0 ? '#EF4444' : '#10B981', bgColor: dueAmount > 0 ? '#FEE2E2' : '#D1FAE5' },
          { title: 'Library Fine', value: formatCurrency(totalFine), icon: IndianRupee, color: totalFine > 0 ? '#EF4444' : '#10B981', bgColor: totalFine > 0 ? '#FEE2E2' : '#D1FAE5' },
          { title: 'Books Borrowed', value: books.length, icon: BookOpen, color: '#4F46E5', bgColor: '#EDE9FE' },
          { title: 'Upcoming Tasks', value: assignments.length, icon: FileText, color: '#F59E0B', bgColor: '#FEF3C7' },
        ].map((s, i) => (
          <Grid item xs={12} sm={6} md={2.4} key={s.title}>
            <StatCard {...s} loading={loading} delay={i * 0.05} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        {/* Marks performance chart */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Academic Performance</Typography>
            <Typography sx={{ fontSize: '0.8rem', color: '#6B7280', mb: 2.5 }}>Marks across courses</Typography>
            <Box sx={{ height: 200 }}>
              {loading ? <CircularProgress /> : marks.length < 2
                ? <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <Typography sx={{ color: '#9CA3AF' }}>Not enough data yet</Typography>
                  </Box>
                : <Line data={marksChartData} options={{
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#9CA3AF' } },
                      y: { grid: { color: '#F1F5F9' }, ticks: { font: { size: 11 }, color: '#9CA3AF' }, min: 0, max: 150 }
                    }
                  }} />
              }
            </Box>
          </Card>
        </Grid>

        {/* Notifications */}
        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Bell size={18} color="#4F46E5" />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Notifications</Typography>
            </Box>
            {loading ? <CircularProgress /> : notifications.length === 0
              ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 3, fontSize: '0.875rem' }}>No notifications</Typography>
              : notifications.map((n, i) => (
                <Box key={n.id} sx={{ display: 'flex', gap: 1.5, mb: 1.5, pb: 1.5,
                  borderBottom: i < notifications.length - 1 ? '1px solid #F8FAFC' : 'none' }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', mt: 0.8, flexShrink: 0,
                    bgcolor: n.important ? '#EF4444' : '#2563EB' }} />
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.85rem' }}>{n.title}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                      {formatDate(n.createdAt)}
                    </Typography>
                  </Box>
                </Box>
              ))
            }
          </Card>
        </Grid>

        {/* Upcoming assignments */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <FileText size={18} color="#F59E0B" />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Upcoming Assignments</Typography>
            </Box>
            {assignments.length === 0
              ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 3, fontSize: '0.875rem' }}>No upcoming assignments</Typography>
              : assignments.slice(0, 4).map(a => (
                <Box key={a.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  p: 1.5, mb: 1, borderRadius: '12px', bgcolor: '#FFFBF5', border: '1px solid #FEF3C7' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.title}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>{a.courseName}</Typography>
                  </Box>
                  <Chip label={`Due: ${formatDate(a.dueDate)}`} size="small"
                    sx={{ bgcolor: '#FEF3C7', color: '#D97706', fontWeight: 600, fontSize: '0.72rem' }} />
                </Box>
              ))
            }
          </Card>
        </Grid>

        {/* Fee status */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <IndianRupee size={18} color="#10B981" />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Fee Status</Typography>
            </Box>
            {fees.length === 0
              ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 3, fontSize: '0.875rem' }}>No fee records</Typography>
              : fees.map(f => (
                <Box key={f.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  p: 1.5, mb: 1, borderRadius: '12px', bgcolor: '#FAFAFA', border: '1px solid #F1F5F9' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                      Sem {f.semester} – {f.feeType || 'Tuition Fee'}
                    </Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>{formatCurrency(f.amount)} · Due {formatDate(f.dueDate)}</Typography>
                  </Box>
                  <Chip label={f.paymentStatus} size="small"
                    color={f.paymentStatus === 'PAID' || f.paymentStatus === 'WAIVED' ? 'success' : f.paymentStatus === 'OVERDUE' ? 'error' : f.paymentStatus === 'PARTIAL' ? 'info' : 'warning'}
                    sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                </Box>
              ))
            }
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
