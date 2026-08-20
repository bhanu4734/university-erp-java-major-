import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid } from '@mui/material'
import { Clock, MapPin } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { timetableAPI } from '../../services/api'

const DAYS = ['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY']
const DAY_COLORS = {
  MONDAY: '#EEF2FF', TUESDAY: '#DBEAFE', WEDNESDAY: '#CCFBF1',
  THURSDAY: '#D1FAE5', FRIDAY: '#FEF3C7', SATURDAY: '#FEE2E2'
}
const DAY_TEXT = {
  MONDAY: '#4F46E5', TUESDAY: '#2563EB', WEDNESDAY: '#0D9488',
  THURSDAY: '#059669', FRIDAY: '#D97706', SATURDAY: '#DC2626'
}

export default function FacultyTimetable() {
  const [schedule, setSchedule] = useState({})
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    timetableAPI.getMy()
      .then(r => {
        const data = r.data.data || []
        const grouped = {}
        DAYS.forEach(d => { grouped[d] = [] })
        data.forEach(item => {
          if (grouped[item.day]) grouped[item.day].push(item)
        })
        Object.keys(grouped).forEach(d => {
          grouped[d].sort((a, b) => a.startTime?.localeCompare(b.startTime))
        })
        setSchedule(grouped)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const JS_DAY_MAP = ['', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
  const CURRENT_DAY = JS_DAY_MAP[new Date().getDay()] || null

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
  )

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Timetable" subtitle="Your weekly class schedule" />

      <Grid container spacing={2.5}>
        {DAYS.map(day => {
          const classes = schedule[day] || []
          const isToday = day === CURRENT_DAY
          return (
            <Grid item xs={12} sm={6} md={4} key={day}>
              <Card sx={{
                borderRadius: '20px',
                border: isToday ? `2px solid ${DAY_TEXT[day]}` : '1px solid #F1F5F9',
                boxShadow: isToday ? `0 4px 20px ${DAY_COLORS[day]}` : '0 2px 8px rgba(0,0,0,0.04)',
                overflow: 'hidden',
              }}>
                {/* Day header */}
                <Box sx={{ px: 2.5, py: 1.5, bgcolor: DAY_COLORS[day],
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 700, color: DAY_TEXT[day], fontSize: '0.875rem' }}>
                    {day}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {isToday && <Chip label="Today" size="small"
                      sx={{ bgcolor: DAY_TEXT[day], color: '#fff', fontWeight: 700, fontSize: '0.7rem', height: 20 }} />}
                    <Chip label={`${classes.length} class${classes.length !== 1 ? 'es' : ''}`}
                      size="small" sx={{ bgcolor: 'rgba(255,255,255,0.7)', color: DAY_TEXT[day],
                        fontWeight: 600, fontSize: '0.7rem', height: 20 }} />
                  </Box>
                </Box>

                {/* Classes */}
                <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: 80 }}>
                  {classes.length === 0 ? (
                    <Typography sx={{ color: '#CBD5E1', fontSize: '0.85rem', textAlign: 'center', py: 2 }}>
                      No classes
                    </Typography>
                  ) : (
                    classes.map(cls => (
                      <Box key={cls.id} sx={{
                        p: 1.5, borderRadius: '12px', bgcolor: '#F8FAFC',
                        border: '1px solid #F1F5F9',
                      }}>
                        <Typography sx={{ fontWeight: 600, fontSize: '0.875rem', mb: 0.5 }}>
                          {cls.courseName}
                        </Typography>
                        <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', mb: 0.8 }}>
                          {cls.courseCode} • Sem {cls.semester}{cls.section ? ` ${cls.section}` : ''}
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                            <Clock size={11} color="#9CA3AF" />
                            <Typography sx={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>
                              {cls.startTime?.substring(0,5)} – {cls.endTime?.substring(0,5)}
                            </Typography>
                          </Box>
                          {cls.classroom && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                              <MapPin size={11} color="#9CA3AF" />
                              <Typography sx={{ fontSize: '0.75rem', color: '#6B7280' }}>{cls.classroom}</Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    ))
                  )}
                </Box>
              </Card>
            </Grid>
          )
        })}
      </Grid>
    </Box>
  )
}
