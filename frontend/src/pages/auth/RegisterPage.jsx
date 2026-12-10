import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Box, Card, TextField, Button, Typography, InputAdornment,
  IconButton, Alert, CircularProgress } from '@mui/material'
import { Eye, EyeOff, Mail, Lock, User, Phone, GraduationCap } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { authAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  // Self-registration is for students only; faculty and admin accounts are created by the administrator
  const [form, setForm]         = useState({ firstName:'', lastName:'', email:'', password:'', confirm:'', phone:'' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    const email = form.email.trim().toLowerCase()
    try {
      await authAPI.register({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), email,
        password: form.password, phone: form.phone.trim() || null,
      })
      toast.success('Account created successfully!')
      await login(email, form.password)
      navigate('/student/dashboard')
    } catch (err) {
      setError(errorMessage(err, 'Registration failed. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #F5F3FF 0%, #EEF2FF 50%, #DBEAFE 100%)', p: 2 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Card sx={{ width: { xs: '100%', sm: 480 }, borderRadius: '28px',
          boxShadow: '0 32px 80px rgba(79,70,229,0.15)', p: { xs: 3, sm: 5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 4 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: '12px',
              background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <GraduationCap size={22} color="#fff" />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#111827', lineHeight: 1.1 }}>University ERP</Typography>
              <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Create your account</Typography>
            </Box>
          </Box>

          <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 0.5 }}>Create account</Typography>
          <Typography sx={{ color: '#6B7280', mb: 3, fontSize: '0.9rem' }}>
            Student registration. Faculty accounts are created by the administrator.
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px' }}>{error}</Alert>}

          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField fullWidth label="First Name" value={form.firstName} onChange={set('firstName')} required
                InputProps={{ startAdornment: <InputAdornment position="start"><User size={16} color="#9CA3AF" /></InputAdornment> }} />
              <TextField fullWidth label="Last Name" value={form.lastName} onChange={set('lastName')} required />
            </Box>

            <TextField fullWidth label="Email address" type="email" value={form.email} onChange={set('email')} required
              InputProps={{ startAdornment: <InputAdornment position="start"><Mail size={16} color="#9CA3AF" /></InputAdornment> }} />

            <TextField fullWidth label="Phone" value={form.phone} onChange={set('phone')}
              InputProps={{ startAdornment: <InputAdornment position="start"><Phone size={16} color="#9CA3AF" /></InputAdornment> }} />

            <TextField fullWidth label="Password" type={showPass ? 'text' : 'password'}
              value={form.password} onChange={set('password')} required autoComplete="new-password"
              helperText="At least 8 characters"
              InputProps={{
                startAdornment: <InputAdornment position="start"><Lock size={16} color="#9CA3AF" /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }} />

            <TextField fullWidth label="Confirm Password" type={showPass ? 'text' : 'password'}
              value={form.confirm} onChange={set('confirm')} required autoComplete="new-password"
              error={!!form.confirm && form.confirm !== form.password}
              InputProps={{ startAdornment: <InputAdornment position="start"><Lock size={16} color="#9CA3AF" /></InputAdornment> }} />

            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading}
              sx={{ mt: 0.5, py: 1.4, borderRadius: '12px', fontWeight: 700, fontSize: '0.95rem' }}>
              {loading ? <CircularProgress size={22} color="inherit" /> : 'Create Account'}
            </Button>
          </Box>

          <Typography sx={{ mt: 3, textAlign: 'center', fontSize: '0.875rem', color: '#6B7280' }}>
            Already have an account?{' '}
            <Typography component={Link} to="/login"
              sx={{ color: '#4F46E5', fontWeight: 600, '&:hover': { color: '#2563EB' } }}>
              Sign in
            </Typography>
          </Typography>
        </Card>
      </motion.div>
    </Box>
  )
}
