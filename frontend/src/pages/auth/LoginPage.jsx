import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Box, Card, CardContent, TextField, Button, Typography, Divider,
  InputAdornment, IconButton, Checkbox, FormControlLabel, Alert, CircularProgress } from '@mui/material'
import { Eye, EyeOff, Mail, Lock, GraduationCap, Users, BookOpen, BarChart3 } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

const FloatingCard = ({ icon: Icon, label, value, color, style }) => (
  <motion.div
    animate={{ y: [0, -8, 0] }}
    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: style?.delay || 0 }}
    style={{ position: 'absolute', ...style }}
  >
    <Box sx={{
      bgcolor: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(12px)',
      borderRadius: '14px', px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.2,
      boxShadow: '0 8px 32px rgba(0,0,0,0.12)', border: '1px solid rgba(255,255,255,0.6)',
      minWidth: 140,
    }}>
      <Box sx={{ width: 34, height: 34, borderRadius: '10px', bgcolor: color + '20',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
        <Icon size={16} />
      </Box>
      <Box>
        <Typography sx={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 500 }}>{label}</Typography>
        <Typography sx={{ fontSize: '0.9rem', color: '#111827', fontWeight: 700 }}>{value}</Typography>
      </Box>
    </Box>
  </motion.div>
)

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm]         = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.firstName}!`)
      if (user.role === 'ADMIN')   navigate('/admin/dashboard')
      else if (user.role === 'FACULTY') navigate('/faculty/dashboard')
      else navigate('/student/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 50%, #DBEAFE 100%)',
      p: 2,
    }}>
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}>
        <Card sx={{
          width: { xs: '100%', md: 900 }, maxWidth: '100%',
          borderRadius: '28px', overflow: 'hidden',
          boxShadow: '0 32px 80px rgba(79,70,229,0.18)',
          display: 'flex', minHeight: 520,
        }}>
          {/* ── LEFT: Form ──────────────────────────────────────────── */}
          <Box sx={{ flex: 1, p: { xs: 3, md: 5 }, display: 'flex', flexDirection: 'column',
            justifyContent: 'center' }}>
            {/* Logo */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
              <Box sx={{ width: 42, height: 42, borderRadius: '12px',
                background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <GraduationCap size={22} color="#fff" />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#111827', lineHeight: 1.1 }}>
                  University ERP
                </Typography>
                <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Academic Management</Typography>
              </Box>
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 0.5 }}>
              Welcome back
            </Typography>
            <Typography sx={{ color: '#6B7280', mb: 3.5, fontSize: '0.925rem' }}>
              Sign in to your account to continue
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px' }}>{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField fullWidth label="Email address" type="email"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                required autoFocus autoComplete="email"
                InputProps={{ startAdornment: (
                  <InputAdornment position="start"><Mail size={16} color="#9CA3AF" /></InputAdornment>
                )}}
              />

              <TextField fullWidth label="Password" type={showPass ? 'text' : 'password'}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                required autoComplete="current-password"
                InputProps={{
                  startAdornment: (<InputAdornment position="start"><Lock size={16} color="#9CA3AF" /></InputAdornment>),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <FormControlLabel control={<Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)} size="small" />}
                  label={<Typography sx={{ fontSize: '0.85rem', color: '#6B7280' }}>Remember me</Typography>} />
                <Typography component={Link} to="/forgot-password"
                  sx={{ fontSize: '0.85rem', color: '#4F46E5', fontWeight: 600, '&:hover': { color: '#2563EB' } }}>
                  Forgot password?
                </Typography>
              </Box>

              <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
                sx={{ mt: 0.5, py: 1.4, borderRadius: '12px', fontWeight: 700, fontSize: '0.95rem' }}>
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign in'}
              </Button>
            </Box>

            <Box sx={{ mt: 3 }}>
              <Divider sx={{ '&::before, &::after': { borderColor: '#E5E7EB' } }}>
                <Typography sx={{ fontSize: '0.8rem', color: '#9CA3AF', px: 1 }}>Demo credentials</Typography>
              </Divider>
              <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                {[
                  { role: 'Admin',   email: 'admin@university.edu',            color: '#4F46E5' },
                  { role: 'Faculty', email: 'rajesh.kumar@university.edu',     color: '#2563EB' },
                  { role: 'Student', email: 'arjun.singh@student.university.edu', color: '#14B8A6' },
                ].map(({ role, email, color }) => (
                  <Button key={role} variant="outlined" size="small" fullWidth
                    onClick={() => setForm({ email, password: 'Admin@123' })}
                    sx={{ borderRadius: '10px', borderColor: '#E5E7EB', color: '#6B7280', fontSize: '0.8rem',
                      justifyContent: 'flex-start', px: 2, gap: 1.5, fontWeight: 500,
                      '&:hover': { borderColor: color, color } }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color }} />
                    {role}: {email}
                  </Button>
                ))}
              </Box>
            </Box>

            <Typography sx={{ mt: 3, textAlign: 'center', fontSize: '0.85rem', color: '#6B7280' }}>
              Don&rsquo;t have an account?{' '}
              <Typography component={Link} to="/register"
                sx={{ color: '#4F46E5', fontWeight: 600, '&:hover': { color: '#2563EB' } }}>
                Register here
              </Typography>
            </Typography>
          </Box>

          {/* ── RIGHT: Illustration ─────────────────────────────────── */}
          <Box sx={{
            flex: 1, display: { xs: 'none', md: 'flex' }, position: 'relative',
            background: 'linear-gradient(145deg, #4F46E5 0%, #2563EB 55%, #14B8A6 100%)',
            alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          }}>
            {/* Background blobs */}
            {[{ top: -60, right: -60, size: 220, opacity: 0.15 },
              { bottom: -40, left: -40, size: 200, opacity: 0.12 },
              { top: '40%', right: 20, size: 120, opacity: 0.1 },
            ].map((blob, i) => (
              <Box key={i} sx={{
                position: 'absolute', width: blob.size, height: blob.size,
                borderRadius: '50%', bgcolor: '#fff', opacity: blob.opacity,
                top: blob.top, bottom: blob.bottom, left: blob.left, right: blob.right,
              }} />
            ))}

            {/* Centre illustration */}
            <Box sx={{ position: 'relative', zIndex: 1, textAlign: 'center', px: 4 }}>
              <motion.div animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
                <Box sx={{ width: 120, height: 120, borderRadius: '30px', mx: 'auto', mb: 3,
                  bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px solid rgba(255,255,255,0.25)',
                  boxShadow: '0 16px 48px rgba(0,0,0,0.2)' }}>
                  <GraduationCap size={56} color="#fff" />
                </Box>
              </motion.div>

              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1.5rem', mb: 1 }}>
                Smart Campus
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.9rem', maxWidth: 240, mx: 'auto' }}>
                All your academic operations in one unified platform
              </Typography>
            </Box>

            {/* Floating cards */}
            <FloatingCard icon={Users}    label="Students Enrolled" value="2,480"
              color="#10B981" style={{ top: 48, left: 24, delay: 0 }} />
            <FloatingCard icon={BarChart3} label="Avg Attendance"    value="87%"
              color="#F59E0B" style={{ bottom: 100, left: 16, delay: 1 }} />
            <FloatingCard icon={BookOpen} label="Courses Active"    value="142"
              color="#4F46E5" style={{ top: 160, right: 12, delay: 0.5 }} />
          </Box>
        </Card>
      </motion.div>
    </Box>
  )
}
