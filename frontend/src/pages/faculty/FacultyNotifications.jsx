import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Button } from '@mui/material'
import { Bell, AlertCircle, Check } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { notificationsAPI } from '../../services/api'
import toast from 'react-hot-toast'

export default function FacultyNotifications() {
  const [notifications, setNotifications] = useState([])
  const [readIds, setReadIds]             = useState([])
  const [loading, setLoading]             = useState(true)

  const loadNotifications = () => {
    setLoading(true)
    Promise.all([
      notificationsAPI.getMy({ size: 50 }).catch(() => ({ data: { data: { content: [] } } })),
      notificationsAPI.getReadIds().catch(() => ({ data: { data: [] } }))
    ]).then(([notifRes, readRes]) => {
      setNotifications(notifRes.data.data.content || [])
      setReadIds(readRes.data.data || [])
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead()
      toast.success('All notifications marked as read')
      loadNotifications()
    } catch {
      toast.error('Failed to update notifications')
    }
  }

  const handleMarkRead = async (id) => {
    if (readIds.includes(id)) return
    try {
      await notificationsAPI.markRead(id)
      setReadIds(prev => [...prev, id])
    } catch {
      // Not critical: the notice simply stays unread and can be retried
    }
  }

  const isRead = (id) => readIds.includes(id)

  return (
    <Box className="page-fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <PageHeader title="Notifications" subtitle={`${notifications.filter(n => !isRead(n.id)).length} unread`} />
        {notifications.length > 0 && (
          <Button
            size="small"
            variant="outlined"
            onClick={handleMarkAllRead}
            startIcon={<Check size={16} />}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, height: 'fit-content' }}
          >
            Mark All as Read
          </Button>
        )}
      </Box>

      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
        : notifications.length === 0
        ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 8 }}>No notifications</Typography>
        : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {notifications.map(n => {
              const read = isRead(n.id)
              return (
                <Card key={n.id}
                  onClick={() => handleMarkRead(n.id)}
                  sx={{ borderRadius: '16px',
                    border: `1px solid ${n.important ? '#FECACA' : '#F1F5F9'}`,
                    bgcolor: n.important ? '#FFFAFA' : '#fff',
                    opacity: read ? 0.7 : 1,
                    cursor: read ? 'default' : 'pointer',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    p: 2.5, display: 'flex', gap: 2,
                    '&:hover': { bgcolor: read ? 'inherit' : '#FAFBFD' } }}>
                  <Box sx={{ width: 40, height: 40, borderRadius: '12px',
                    bgcolor: n.important ? '#FEE2E2' : '#EEF2FF',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: n.important ? '#EF4444' : '#4F46E5', flexShrink: 0 }}>
                    {n.important ? <AlertCircle size={18} /> : <Bell size={18} />}
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.95rem' }}>{n.title}</Typography>
                      {n.important && <Chip label="Important" size="small" color="error"
                        sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />}
                      {!read && <Chip label="New" size="small" color="primary"
                        sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />}
                    </Box>
                    <Typography sx={{ fontSize: '0.875rem', color: '#374151', mb: 1, lineHeight: 1.6 }}>
                      {n.message}
                    </Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                      {new Date(n.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}
                    </Typography>
                  </Box>
                </Card>
              )
            })}
          </Box>
        )}
    </Box>
  )
}
