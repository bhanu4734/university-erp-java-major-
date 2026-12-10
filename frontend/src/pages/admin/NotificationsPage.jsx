import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, Tabs, Tab, Card, FormControlLabel, Switch, CircularProgress } from '@mui/material'
import { Plus, Pencil, Trash2, Bell, AlertCircle, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { notificationsAPI } from '../../services/api'

const EMPTY = { title:'', message:'', targetRole:'', important: false }

export default function NotificationsPage() {
  const [tab, setTab]           = useState(0) // 0: Inbox, 1: Manager
  const [rows, setRows]         = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(0)
  const [size, setSize]         = useState(10)
  const [loading, setLoading]   = useState(false)
  const [open, setOpen]         = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY)
  const [saving, setSaving]     = useState(false)

  // Inbox variables
  const [inbox, setInbox]       = useState([])
  const [readIds, setReadIds]   = useState([])
  const [loadingInbox, setLoadingInbox] = useState(false)

  const loadInbox = useCallback(async () => {
    setLoadingInbox(true)
    try {
      const [notifRes, readRes] = await Promise.all([
        notificationsAPI.getMy({ size: 50 }).catch(() => ({ data: { data: { content: [] } } })),
        notificationsAPI.getReadIds().catch(() => ({ data: { data: [] } }))
      ])
      setInbox(notifRes.data?.data?.content || [])
      setReadIds(readRes.data?.data || [])
    } finally { setLoadingInbox(false) }
  }, [])

  const loadManager = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await notificationsAPI.getAll({ page, size })
      setRows(data.data.content || []); setTotal(data.data.totalElements || 0)
    } finally { setLoading(false) }
  }, [page, size])

  useEffect(() => {
    if (tab === 0) loadInbox()
    else loadManager()
  }, [tab, loadInbox, loadManager])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ title: row.title, message: row.message, targetRole: row.targetRole || '', important: row.important })
    setOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload = {
        ...form,
        targetRole: form.targetRole === "" ? null : form.targetRole
      }
      if (editing) await notificationsAPI.update(editing.id, payload)
      else          await notificationsAPI.create(payload)
      toast.success(editing ? 'Updated' : 'Notification sent')
      setOpen(false); loadManager()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete notification?')) return
    try { await notificationsAPI.delete(id); toast.success('Deleted'); loadManager() }
    catch { toast.error('Failed') }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead()
      toast.success('All notifications marked as read')
      loadInbox()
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

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const roleColor = { ADMIN: 'error', FACULTY: 'info', STUDENT: 'success' }

  const columns = [
    { id: 'title', label: 'Title', minWidth: 200,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: r.important ? '#FEE2E2' : '#EEF2FF',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.important ? '#EF4444' : '#4F46E5' }}>
            <Bell size={14} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.title}</Typography>
            {r.important && <Chip label="Important" size="small" color="error"
              sx={{ height: 16, fontSize: '0.65rem', fontWeight: 700, mt: 0.3 }} />}
          </Box>
        </Box>
      )},
    { id: 'message', label: 'Message', minWidth: 280,
      render: r => <Typography sx={{ fontSize: '0.85rem', color: '#6B7280',
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 280 }}>{r.message}</Typography> },
    { id: 'targetRole', label: 'Audience', minWidth: 110,
      render: r => r.targetRole
        ? <Chip label={r.targetRole} size="small" color={roleColor[r.targetRole] || 'default'}
            sx={{ fontWeight: 600, fontSize: '0.75rem' }} />
        : <Chip label="Everyone" size="small" sx={{ bgcolor: '#F1F5F9', fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'createdAt', label: 'Date', minWidth: 110,
      render: r => <Typography sx={{ fontSize: '0.8rem', color: '#9CA3AF' }}>
        {new Date(r.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
      </Typography> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)} sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)} sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <PageHeader title="Notifications" subtitle={tab === 0 ? `${inbox.filter(n => !isRead(n.id)).length} unread` : 'Broadcast system notifications'} />
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab label="My Inbox" />
          <Tab label="Broadcast Manager" />
        </Tabs>
      </Box>

      {tab === 0 ? (
        <>
          {inbox.length > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
              <Button
                size="small"
                variant="outlined"
                onClick={handleMarkAllRead}
                startIcon={<Check size={16} />}
                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}
              >
                Mark All as Read
              </Button>
            </Box>
          )}

          {loadingInbox ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
          ) : inbox.length === 0 ? (
            <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 8 }}>No notifications in your inbox</Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {inbox.map(n => {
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
        </>
      ) : (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>
              New Broadcast
            </Button>
          </Box>
          <DataTable columns={columns} rows={rows} loading={loading} total={total}
            page={page} rowsPerPage={size} onPageChange={setPage}
            onRowsPerPageChange={v => { setSize(v); setPage(0) }} />
        </>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Broadcast' : 'New Broadcast'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField fullWidth label="Title" value={form.title} onChange={set('title')} required />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Audience</InputLabel>
                <Select value={form.targetRole} onChange={set('targetRole')} label="Audience">
                  <MenuItem value="">Everyone</MenuItem>
                  <MenuItem value="STUDENT">Students Only</MenuItem>
                  <MenuItem value="FACULTY">Faculty Only</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <FormControlLabel control={<Switch checked={form.important} onChange={e => setForm(f => ({ ...f, important: e.target.checked }))} />} label="Mark as Important" />
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Message" value={form.message} onChange={set('message')} multiline rows={4} required />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Sending…' : editing ? 'Update' : 'Broadcast'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
