import { useEffect, useState, useCallback } from 'react'
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Grid, Select, MenuItem, FormControl, InputLabel,
  Chip, IconButton, Tooltip, Typography, CircularProgress, Card } from '@mui/material'
import { Plus, Pencil, Trash2, Clock, FileText, Check } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import DataTable  from '../../components/common/DataTable'
import { assignmentsAPI, coursesAPI, submissionsAPI } from '../../services/api'
import { errorMessage, formatDate, isPastDate, todayLocal } from '../../utils/helpers'

const EMPTY = { title:'', description:'', dueDate:'', courseId:'', maxMarks:100 }

export default function AssignmentsPage() {
  const [rows, setRows]       = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(0)
  const [size, setSize]       = useState(10)
  const [loading, setLoading] = useState(false)
  const [courses, setCourses] = useState([])
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm]       = useState(EMPTY)
  const [saving, setSaving]   = useState(false)

  // Submissions review state
  const [subsOpen, setSubsOpen] = useState(false)
  const [subs, setSubs]         = useState([])
  const [loadingSubs, setLoadingSubs] = useState(false)
  const [selectedAsg, setSelectedAsg] = useState(null)
  const [gradingSub, setGradingSub]   = useState(null)
  const [gradeForm, setGradeForm]     = useState({ marks: '', feedback: '' })
  const [grading, setGrading]         = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await assignmentsAPI.getMy({ page, size })
      setRows(data.data.content || [])
      setTotal(data.data.totalElements || 0)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not load assignments'))
    } finally { setLoading(false) }
  }, [page, size])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    coursesAPI.getMy()
      .then(r => setCourses(r.data.data || []))
      .catch(e => toast.error(errorMessage(e, 'Could not load your courses')))
  }, [])

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true) }
  const openEdit   = (row) => {
    setEditing(row)
    setForm({ title: row.title, description: row.description || '',
      dueDate: row.dueDate, courseId: row.courseId, maxMarks: row.maxMarks || 100 })
    setOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim() || !form.courseId || !form.dueDate) {
      toast.error('Title, course and due date are required'); return
    }
    if (!editing && isPastDate(form.dueDate)) { toast.error('Due date cannot be in the past'); return }
    const maxMarks = Number(form.maxMarks)
    if (!maxMarks || maxMarks <= 0) { toast.error('Max marks must be greater than 0'); return }
    const payload = { ...form, title: form.title.trim(), description: form.description.trim() || null, maxMarks }
    setSaving(true)
    try {
      if (editing) await assignmentsAPI.update(editing.id, payload)
      else          await assignmentsAPI.create(payload)
      toast.success(editing ? 'Assignment updated' : 'Assignment created')
      setOpen(false); load()
    } catch (e) { toast.error(errorMessage(e, 'Could not save the assignment')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment?')) return
    try { await assignmentsAPI.delete(id); toast.success('Assignment deleted'); load() }
    catch (e) { toast.error(errorMessage(e, 'Could not delete the assignment')) }
  }

  const openSubmissions = async (row) => {
    setSelectedAsg(row)
    setGradingSub(null)
    setLoadingSubs(true)
    setSubsOpen(true)
    try {
      const { data } = await submissionsAPI.getByAssignment(row.id)
      setSubs(data.data || [])
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to load submissions'))
    } finally {
      setLoadingSubs(false)
    }
  }

  const startGrading = (sub) => {
    setGradingSub(sub)
    setGradeForm({ marks: sub.marks != null ? sub.marks.toString() : '', feedback: sub.feedback || '' })
  }

  const handleGrade = async () => {
    if (!gradeForm.marks.trim()) {
      toast.error('Please enter marks')
      return
    }
    const marks = Number(gradeForm.marks)
    if (marks < 0 || (selectedAsg?.maxMarks && marks > selectedAsg.maxMarks)) {
      toast.error(`Marks must be between 0 and ${selectedAsg?.maxMarks}`)
      return
    }
    setGrading(true)
    try {
      await submissionsAPI.grade(gradingSub.id, marks, gradeForm.feedback.trim() || undefined)
      toast.success('Submission graded and reviewed')
      setGradingSub(null)
      // refresh submissions
      const { data } = await submissionsAPI.getByAssignment(selectedAsg.id)
      setSubs(data.data || [])
      load()
    } catch (e) {
      toast.error(errorMessage(e, 'Failed to save grade'))
    } finally {
      setGrading(false)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  // Due today is not overdue (new Date('YYYY-MM-DD') is midnight UTC, which made it look past)
  const isPast = isPastDate

  const columns = [
    { id: 'title', label: 'Assignment', minWidth: 220,
      render: r => (
        <Box>
          <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.title}</Typography>
          <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{r.courseName}</Typography>
        </Box>
      )},
    { id: 'courseCode', label: 'Course', minWidth: 100,
      render: r => <Chip label={r.courseCode} size="small"
        sx={{ bgcolor: '#F1F5F9', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.8rem' }} /> },
    { id: 'dueDate', label: 'Due Date', minWidth: 120,
      render: r => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <Clock size={12} color={isPast(r.dueDate) ? '#EF4444' : '#9CA3AF'} />
          <Typography sx={{ fontSize: '0.85rem', color: isPast(r.dueDate) ? '#EF4444' : '#374151',
            fontWeight: isPast(r.dueDate) ? 600 : 400 }}>
            {formatDate(r.dueDate)}
          </Typography>
        </Box>
      )},
    { id: 'submissionCount', label: 'Submissions', minWidth: 110, align: 'center',
      render: r => (
        <Tooltip title="View Student Submissions">
          <Chip label={r.submissionCount || 0} size="small" onClick={() => openSubmissions(r)}
            sx={{ bgcolor: '#DBEAFE', color: '#2563EB', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', '&:hover': { bgcolor: '#BFDBFE' } }} />
        </Tooltip>
      )},
    { id: 'maxMarks', label: 'Max Marks', minWidth: 90, align: 'center',
      render: r => <Typography sx={{ fontWeight: 600 }}>{r.maxMarks || '—'}</Typography> },
    { id: 'active', label: 'Status', minWidth: 90,
      render: r => <Chip label={r.active ? 'Active' : 'Closed'} size="small"
        color={r.active ? 'success' : 'default'} sx={{ fontWeight: 600, fontSize: '0.75rem' }} /> },
    { id: 'actions', label: 'Actions', minWidth: 90, align: 'center',
      render: r => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(r)}
            sx={{ color: '#4F46E5', '&:hover': { bgcolor: '#EEF2FF' } }}><Pencil size={15} /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" onClick={() => handleDelete(r.id)}
            sx={{ color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2' } }}><Trash2 size={15} /></IconButton></Tooltip>
        </Box>
      )},
  ]

  return (
    <Box className="page-fade-in">
      <PageHeader title="Assignments" subtitle={`${total} assignments`}
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={openCreate}>New Assignment</Button>} />

      <DataTable columns={columns} rows={rows} loading={loading} total={total}
        page={page} rowsPerPage={size} onPageChange={setPage}
        onRowsPerPageChange={v => { setSize(v); setPage(0) }} />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>{editing ? 'Edit Assignment' : 'New Assignment'}</DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField fullWidth label="Assignment Title" value={form.title} onChange={set('title')} required />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Course</InputLabel>
                <Select value={form.courseId} onChange={set('courseId')} label="Course">
                  {courses.map(c => <MenuItem key={c.id} value={c.id}>{c.courseCode} – {c.courseName}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Due Date" type="date" value={form.dueDate}
                onChange={set('dueDate')} InputLabelProps={{ shrink: true }} required
                inputProps={{ min: editing ? undefined : todayLocal() }} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Max Marks" type="number" value={form.maxMarks} onChange={set('maxMarks')}
                required inputProps={{ min: 1, max: 1000 }} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Description" value={form.description}
                onChange={set('description')} multiline rows={4} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6B7280' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Submissions Dialog */}
      <Dialog open={subsOpen} onClose={() => setSubsOpen(false)} maxWidth="md" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Submissions for: {selectedAsg?.title}
        </DialogTitle>
        <DialogContent dividers>
          {loadingSubs ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
          ) : subs.length === 0 ? (
            <Typography sx={{ color: '#9CA3AF', py: 4, textAlign: 'center' }}>No student submissions yet.</Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {subs.map(sub => (
                <Card key={sub.id} sx={{ p: 2.5, borderRadius: '16px', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.9rem' }}>{sub.studentName}</Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
                        Submitted: {new Date(sub.submittedDate).toLocaleString()}
                      </Typography>
                    </Box>
                    <Chip label={sub.graded ? 'Reviewed' : 'Pending Review'} size="small"
                      color={sub.graded ? 'success' : 'warning'} sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, p: 1, borderRadius: '8px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9', width: 'fit-content' }}>
                    <FileText size={16} color="#6B7280" />
                    <Typography sx={{ fontSize: '0.8rem', color: '#475569', fontWeight: 500 }}>
                      {sub.fileName}
                    </Typography>
                  </Box>

                  {sub.graded && gradingSub?.id !== sub.id ? (
                    <Box sx={{ p: 1.5, borderRadius: '10px', bgcolor: '#ECFDF5', border: '1px solid #D1FAE5',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                      <Box>
                      <Typography sx={{ fontSize: '0.8rem', color: '#065F46', fontWeight: 700 }}>
                        Marks: {sub.marks} / {selectedAsg?.maxMarks}
                      </Typography>
                      {sub.feedback && (
                        <Typography sx={{ fontSize: '0.75rem', color: '#047857', mt: 0.5 }}>
                          Feedback: &ldquo;{sub.feedback}&rdquo;
                        </Typography>
                      )}
                      </Box>
                      <Button size="small" onClick={() => startGrading(sub)} sx={{ textTransform: 'none' }}>Edit grade</Button>
                    </Box>
                  ) : (
                    <Box>
                      {gradingSub?.id === sub.id ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1.5, p: 2, border: '1px solid #E5E7EB', borderRadius: '12px' }}>
                          <Box sx={{ display: 'flex', gap: 2 }}>
                            <TextField size="small" label="Marks" type="number" value={gradeForm.marks}
                              onChange={e => setGradeForm(prev => ({ ...prev, marks: e.target.value }))} required sx={{ width: 140 }}
                              inputProps={{ min: 0, max: selectedAsg?.maxMarks }} helperText={`out of ${selectedAsg?.maxMarks ?? '—'}`} />
                            <TextField size="small" label="Feedback" value={gradeForm.feedback}
                              onChange={e => setGradeForm(prev => ({ ...prev, feedback: e.target.value }))} fullWidth />
                          </Box>
                          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                            <Button size="small" variant="outlined" onClick={() => setGradingSub(null)}>Cancel</Button>
                            <Button size="small" variant="contained" onClick={handleGrade} disabled={grading}>
                              {grading ? 'Saving...' : 'Submit Review'}
                            </Button>
                          </Box>
                        </Box>
                      ) : (
                        <Button size="small" variant="outlined" startIcon={<Check size={14} />} onClick={() => startGrading(sub)} sx={{ textTransform: 'none', borderRadius: '8px' }}>
                          Grade & Review
                        </Button>
                      )}
                    </Box>
                  )}
                </Card>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setSubsOpen(false)} sx={{ color: '#6B7280' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
