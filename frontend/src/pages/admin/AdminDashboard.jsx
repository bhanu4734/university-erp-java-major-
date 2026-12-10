import { useEffect, useState } from 'react'
import { Box, Grid, Card, Typography, CircularProgress,
  List, ListItem, Chip } from '@mui/material'
import { UserCog, BookOpen, Building2, IndianRupee, Library,
  Bell, GraduationCap } from 'lucide-react'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import { Chart, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js'
import { motion } from 'framer-motion'
import StatCard from '../../components/common/StatCard'
import PageHeader from '../../components/common/PageHeader'
import { dashboardAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

Chart.register(CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler)

const fmt = (n) => n == null ? '0' : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n)
const fmtCurrency = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

export default function AdminDashboard() {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardAPI.getAdmin()
      .then(r => setData(r.data.data))
      .catch(e => toast.error(errorMessage(e, 'Could not load the dashboard')))
      .finally(() => setLoading(false))
  }, [])

  // Real data from the API (the charts used to show hard-coded numbers)
  const attendanceTrend = data?.attendanceTrend || {}
  const feeTrend = data?.feeCollectionTrend || {}
  const hasAttendance = Object.keys(attendanceTrend).length > 0

  const attendanceChartData = {
    labels: Object.keys(attendanceTrend),
    datasets: [{
      label: 'Attendance %',
      data: Object.values(attendanceTrend),
      fill: true,
      borderColor: '#2563EB',
      backgroundColor: 'rgba(37,99,235,0.08)',
      tension: 0.4,
      borderWidth: 2,
      pointRadius: 4,
      pointBackgroundColor: '#2563EB',
    }],
  }

  const feeChartData = {
    labels: Object.keys(feeTrend),
    datasets: [{
      label: 'Fee Collection (₹)',
      data: Object.values(feeTrend),
      backgroundColor: 'rgba(79,70,229,0.15)',
      borderColor: '#4F46E5',
      borderWidth: 2,
      borderRadius: 8,
    }],
  }

  const deptData = data?.studentsByDepartment || {}
  const deptChartData = {
    labels: Object.keys(deptData),
    datasets: [{
      data: Object.values(deptData),
      backgroundColor: ['#2563EB','#4F46E5','#14B8A6','#10B981','#F59E0B','#EF4444','#8B5CF6','#0EA5E9','#84CC16','#EC4899'],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  }

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { cornerRadius: 10 } },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#9CA3AF' } },
      y: { grid: { color: '#F1F5F9' }, ticks: { font: { size: 11 }, color: '#9CA3AF' } },
    },
  }
  const donutOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'right', labels: { font: { size: 11 }, padding: 12, boxWidth: 10, borderRadius: 4 } } },
    cutout: '72%',
  }

  return (
    <Box className="page-fade-in">
      <PageHeader title="Dashboard" subtitle={`Welcome back! Here's what's happening today.`} />

      {/* Stat cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {[
          { title: 'Students',       value: fmt(data?.totalStudents), icon: GraduationCap, color: '#2563EB', bgColor: '#DBEAFE' },
          { title: 'Faculty',        value: fmt(data?.totalFaculty),  icon: UserCog,       color: '#4F46E5', bgColor: '#EDE9FE' },
          { title: 'Active Courses', value: fmt(data?.totalCourses),  icon: BookOpen,      color: '#14B8A6', bgColor: '#CCFBF1' },
          { title: 'Departments',    value: fmt(data?.totalDepartments), icon: Building2,  color: '#10B981', bgColor: '#D1FAE5' },
          { title: 'Fee Collected',  value: fmtCurrency(data?.totalFeeCollected), icon: IndianRupee, color: '#F59E0B', bgColor: '#FEF3C7',
            subtitle: `${fmtCurrency(data?.totalFeePending)} outstanding` },
          { title: 'Books Issued',   value: fmt(data?.booksIssued),   icon: Library,       color: '#EF4444', bgColor: '#FEE2E2',
            subtitle: `of ${fmt(data?.totalBooks)} titles` },
        ].map((s, i) => (
          <Grid item xs={12} sm={6} md={4} lg={2} key={s.title}>
            <StatCard {...s} loading={loading} delay={i * 0.05} />
          </Grid>
        ))}
      </Grid>

      {/* Charts row */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Attendance trend */}
        <Grid item xs={12} md={8}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)', p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Attendance Trend</Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>Daily attendance, last 7 days</Typography>
                </Box>
                <Chip label={`Overall ${data?.overallAttendancePercentage ?? 0}%`} size="small"
                  sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 600, fontSize: '0.75rem' }} />
              </Box>
              <Box sx={{ height: 220 }}>
                {loading ? <CircularProgress />
                  : hasAttendance ? <Line data={attendanceChartData} options={{ ...chartOpts,
                      scales: { ...chartOpts.scales, y: { ...chartOpts.scales.y, min: 0, max: 100 } } }} />
                  : <Typography sx={{ color: '#9CA3AF', textAlign: 'center', pt: 10 }}>No attendance marked in the last 7 days</Typography>}
              </Box>
            </Card>
          </motion.div>
        </Grid>

        {/* Department distribution */}
        <Grid item xs={12} md={4}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)', p: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Students by Dept</Typography>
              <Typography sx={{ fontSize: '0.8rem', color: '#6B7280', mb: 2.5 }}>Distribution</Typography>
              <Box sx={{ height: 220 }}>
                {loading || !Object.keys(deptData).length
                  ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
                      {loading ? <CircularProgress /> : <Typography color="text.secondary">No data</Typography>}
                    </Box>
                  : <Doughnut data={deptChartData} options={donutOpts} />
                }
              </Box>
            </Card>
          </motion.div>
        </Grid>
      </Grid>

      {/* Fee chart + Notifications */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={7}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)', p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Fee Collection</Typography>
                  <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>Last 6 months</Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography sx={{ fontWeight: 700, color: '#10B981', fontSize: '1.1rem' }}>
                    {fmtCurrency(data?.totalFeeCollected)}
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>Total collected</Typography>
                </Box>
              </Box>
              <Box sx={{ height: 200 }}>
                {loading ? <CircularProgress /> : <Bar data={feeChartData} options={chartOpts} />}
              </Box>
            </Card>
          </motion.div>
        </Grid>

        {/* Recent Notifications */}
        <Grid item xs={12} md={5}>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
            <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)', p: 3, height: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                <Bell size={18} color="#4F46E5" />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Recent Notifications</Typography>
              </Box>
              {loading ? <CircularProgress /> : (
                <List disablePadding>
                  {(data?.recentNotifications || []).slice(0, 5).map((n, i) => (
                    <ListItem key={n.id} disablePadding
                      sx={{ mb: 1.5, pb: 1.5, borderBottom: i < 4 ? '1px solid #F8FAFC' : 'none' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, width: '100%' }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', mt: 0.8, flexShrink: 0,
                          bgcolor: n.important ? '#EF4444' : '#2563EB' }} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600, fontSize: '0.85rem',
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {n.title}
                          </Typography>
                          <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', mt: 0.3 }}>
                            {n.targetRole ? n.targetRole : 'Everyone'} • {
                              new Date(n.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short' })}
                          </Typography>
                        </Box>
                        {n.important && <Chip label="!" size="small"
                          sx={{ bgcolor: '#FEE2E2', color: '#EF4444', fontWeight: 700,
                            fontSize: '0.7rem', height: 20, minWidth: 20, px: 0 }} />}
                      </Box>
                    </ListItem>
                  ))}
                  {!(data?.recentNotifications?.length) && (
                    <Typography sx={{ color: '#9CA3AF', fontSize: '0.875rem', textAlign: 'center', py: 3 }}>
                      No notifications
                    </Typography>
                  )}
                </List>
              )}
            </Card>
          </motion.div>
        </Grid>
      </Grid>
    </Box>
  )
}
