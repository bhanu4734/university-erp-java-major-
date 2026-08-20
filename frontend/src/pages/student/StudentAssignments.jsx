import { useEffect, useState } from 'react'
import { Box, Card, Typography, Chip, CircularProgress, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material'
import { Clock, CheckCircle, AlertCircle, FileText } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import { assignmentsAPI, studentCoursesAPI, submissionsAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function StudentAssignments() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState({})
  const [loading, setLoading]         = useState(true)
  const [submitOpen, setSubmitOpen]   = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [submissionFileName, setSubmissionFileName] = useState('')
  const [submitting, setSubmitting]   = useState(false)

  const loadAssignments = () => {
    if (!user?.userId) return
    setLoading(true)
    Promise.all([
      studentCoursesAPI.getMy().catch(() => ({ data: { data: [] } })),
      assignmentsAPI.getAll({ size: 100 }).catch(() => ({ data: { data: { content: [] } } })),
      submissionsAPI.getMy().catch(() => ({ data: { data: [] } }))
    ]).then(([coursesRes, assignmentsRes, subsRes]) => {
      const regCourseIds = (coursesRes.data?.data || []).map(rc => rc.courseId)
      const allAsgns = assignmentsRes.data?.data?.content || []
      const filtered = allAsgns.filter(a => regCourseIds.includes(a.courseId))
      setAssignments(filtered)

      const subsMap = {}
      ;(subsRes.data?.data || []).forEach(s => {
        subsMap[s.assignmentId] = s
      })
      setSubmissions(subsMap)
    }).finally(() => setLoading(false))
  }

  useEffect(() => {
    loadAssignments()
  }, [user])

  const openSubmitDialog = (asgn) => {
    setSelectedAssignment(asgn)
    setSubmissionFileName('')
    setSubmitOpen(true)
  }

  const handleSubmitAssignment = async () => {
    if (!submissionFileName.trim()) {
      toast.error('Please enter submission details or file name')
      return
    }
    setSubmitting(true)
    try {
      await submissionsAPI.submit({
        assignmentId: selectedAssignment.id,
        fileName: submissionFileName,
        filePath: 'uploads/' + selectedAssignment.id + '_submission.pdf'
      })
      toast.success('Assignment submitted successfully!')
      setSubmitOpen(false)
      loadAssignments()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  const isPast    = (d) => d && new Date(d) < new Date()
  const isDueSoon = (d) => {
    if (!d) return false
    const diff = new Date(d) - new Date()
    return diff > 0 && diff < 3 * 24 * 60 * 60 * 1000
  }

  return (
    <Box className="page-fade-in">
      <PageHeader title="Assignments" subtitle="View and submit class assignments" />
      {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}><CircularProgress /></Box>
        : assignments.length === 0
        ? <Typography sx={{ color: '#9CA3AF', textAlign: 'center', py: 8 }}>No assignments found for your registered courses.</Typography>
        : (
          <Grid container spacing={2.5}>
            {assignments.map(a => {
              const sub = submissions[a.id]
              return (
                <Grid item xs={12} sm={6} md={4} key={a.id}>
                  <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 2.5,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', height: '100%',
                    borderLeft: `4px solid ${sub ? '#10B981' : isPast(a.dueDate) ? '#EF4444' : isDueSoon(a.dueDate) ? '#F59E0B' : '#2563EB'}` }}>
                    
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                      <Chip label={a.courseCode} size="small"
                        sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.75rem' }} />
                      {sub ? (
                        <Chip label="Submitted" size="small" color="success" icon={<CheckCircle size={12} />} sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      ) : isPast(a.dueDate) ? (
                        <Chip label="Overdue" size="small" color="error" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      ) : isDueSoon(a.dueDate) ? (
                        <Chip label="Due Soon" size="small" color="warning" sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
                      ) : null}
                    </Box>

                    <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', mb: 0.5, color: '#111827' }}>{a.title}</Typography>
                    <Typography sx={{ fontSize: '0.8rem', color: '#6B7280', mb: 2, flexGrow: 1 }}>
                      {a.description || 'No description available.'}
                    </Typography>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: sub ? 1.5 : 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Clock size={12} color={isPast(a.dueDate) && !sub ? '#EF4444' : '#9CA3AF'} />
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 500,
                          color: isPast(a.dueDate) && !sub ? '#EF4444' : '#6B7280' }}>
                          {a.dueDate}
                        </Typography>
                      </Box>
                      <Typography sx={{ fontSize: '0.78rem', color: '#9CA3AF' }}>Max: {a.maxMarks ?? '—'} marks</Typography>
                    </Box>

                    {sub ? (
                      <Box sx={{ mt: 'auto', p: 1.5, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', mb: 0.5 }}>
                          Submission: {sub.fileName}
                        </Typography>
                        {sub.graded ? (
                          <Box sx={{ mt: 1 }}>
                            <Typography sx={{ fontSize: '0.75rem', color: '#10B981', fontWeight: 700 }}>
                              Marks: {sub.marks} / {a.maxMarks}
                            </Typography>
                            {sub.feedback && (
                              <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', mt: 0.5, fontStyle: 'italic' }}>
                                Feedback: "{sub.feedback}"
                              </Typography>
                            )}
                          </Box>
                        ) : (
                          <Typography sx={{ fontSize: '0.72rem', color: '#F59E0B', fontWeight: 600, mt: 0.5 }}>
                            Pending Grading
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Button
                        size="small"
                        variant="contained"
                        disabled={isPast(a.dueDate)}
                        onClick={() => openSubmitDialog(a)}
                        sx={{ mt: 2, textTransform: 'none', borderRadius: '10px', fontWeight: 700 }}
                      >
                        Submit Assignment
                      </Button>
                    )}
                  </Card>
                </Grid>
              )
            })}
          </Grid>
        )}

      {/* Submit Dialog */}
      <Dialog open={submitOpen} onClose={() => setSubmitOpen(false)} maxWidth="xs" fullWidth sx={{ '& .MuiDialog-paper': { borderRadius: '20px' } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Submit Assignment</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#6B7280', mb: 2 }}>
            Provide your file name or content description details for: <strong>{selectedAssignment?.title}</strong>
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="File Name or Content Details"
            placeholder="e.g. assignment1_revised.pdf or Solution details..."
            value={submissionFileName}
            onChange={(e) => setSubmissionFileName(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setSubmitOpen(false)} variant="outlined" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button onClick={handleSubmitAssignment} disabled={submitting} variant="contained" sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700 }}>
            {submitting ? 'Submitting...' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
