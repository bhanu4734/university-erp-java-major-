import { useEffect, useState } from 'react'
import { Box, Card, Typography, Avatar, Grid, TextField, Button, Divider, Chip } from '@mui/material'
import { User, Mail, Phone, Shield, Save, KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import { useAuth } from '../../context/AuthContext'
import { usersAPI } from '../../services/api'
import { errorMessage } from '../../utils/helpers'

const EMPTY_PW = { currentPassword: '', newPassword: '', confirm: '' }

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName:  user?.lastName  || '',
    phone:     user?.phone     || '',
  })
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState(EMPTY_PW)
  const [changingPw, setChangingPw] = useState(false)

  // Refresh from the server so the form shows current values (e.g. phone set by the admin)
  useEffect(() => {
    usersAPI.getMe()
      .then(r => {
        const u = r.data.data
        setForm({ firstName: u.firstName || '', lastName: u.lastName || '', phone: u.phone || '' })
        updateUser({ firstName: u.firstName, lastName: u.lastName, phone: u.phone, email: u.email })
      })
      .catch(() => {})
  }, [updateUser])

  const roleColor = { ADMIN: '#4F46E5', FACULTY: '#2563EB', STUDENT: '#14B8A6' }
  const roleBg    = { ADMIN: '#EDE9FE', FACULTY: '#DBEAFE', STUDENT: '#CCFBF1' }

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error('First and last name are required'); return
    }
    setSaving(true)
    try {
      const { data } = await usersAPI.updateMe({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), phone: form.phone.trim() || null,
      })
      const u = data.data
      updateUser({ firstName: u.firstName, lastName: u.lastName, phone: u.phone })
      toast.success('Profile updated')
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update the profile'))
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    if (!pw.currentPassword || !pw.newPassword) { toast.error('Enter your current and new password'); return }
    if (pw.newPassword.length < 8) { toast.error('New password must be at least 8 characters'); return }
    if (pw.newPassword !== pw.confirm) { toast.error('New passwords do not match'); return }
    if (pw.newPassword === pw.currentPassword) { toast.error('New password must be different from the current one'); return }
    setChangingPw(true)
    try {
      await usersAPI.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      toast.success('Password changed')
      setPw(EMPTY_PW)
    } catch (e) {
      toast.error(errorMessage(e, 'Could not change the password'))
    } finally {
      setChangingPw(false)
    }
  }

  return (
    <Box className="page-fade-in">
      <PageHeader title="My Profile" subtitle="Manage your account information" />

      <Grid container spacing={3}>
        {/* Avatar card */}
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3, textAlign: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Avatar sx={{ width: 96, height: 96, bgcolor: '#2563EB', mx: 'auto', mb: 2,
              fontSize: '2rem', fontWeight: 700 }}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </Avatar>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography sx={{ color: '#6B7280', fontSize: '0.875rem', mb: 2 }}>{user?.email}</Typography>
            <Chip label={user?.role} size="small"
              sx={{ bgcolor: roleBg[user?.role], color: roleColor[user?.role],
                fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em' }} />

            <Divider sx={{ my: 3 }} />

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, textAlign: 'left' }}>
              {[
                { icon: User,   label: 'Name',  value: `${user?.firstName} ${user?.lastName}` },
                { icon: Mail,   label: 'Email', value: user?.email },
                { icon: Phone,  label: 'Phone', value: user?.phone || 'Not set' },
                { icon: Shield, label: 'Role',  value: user?.role },
              ].map(({ icon: Icon, label, value }) => (
                <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: '#F8FAFC',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280' }}>
                    <Icon size={14} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', fontWeight: 600,
                      textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</Typography>
                    <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: '#374151' }}>{value}</Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Card>
        </Grid>

        {/* Edit form */}
        <Grid item xs={12} md={8}>
          <Card sx={{ borderRadius: '20px', border: '1px solid #F1F5F9', p: 3,
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Edit Profile</Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="First Name" value={form.firstName} required inputProps={{ maxLength: 100 }}
                  onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Last Name" value={form.lastName} required inputProps={{ maxLength: 100 }}
                  onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Email" value={user?.email || ''} disabled
                  helperText="Contact the administrator to change your email" />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Phone" value={form.phone} inputProps={{ maxLength: 20 }}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </Grid>
            </Grid>

            <Box sx={{ mt: 3 }}>
              <Button variant="contained" startIcon={<Save size={16} />}
                onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save Profile'}
              </Button>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5 }}>Change Password</Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField fullWidth label="Current Password" type="password" autoComplete="current-password"
                  value={pw.currentPassword} onChange={e => setPw(p => ({ ...p, currentPassword: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="New Password" type="password" autoComplete="new-password"
                  helperText="At least 8 characters"
                  value={pw.newPassword} onChange={e => setPw(p => ({ ...p, newPassword: e.target.value }))} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Confirm New Password" type="password" autoComplete="new-password"
                  error={!!pw.confirm && pw.confirm !== pw.newPassword}
                  helperText={pw.confirm && pw.confirm !== pw.newPassword ? 'Passwords do not match' : ' '}
                  value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))} />
              </Grid>
            </Grid>

            <Box sx={{ mt: 3 }}>
              <Button variant="outlined" startIcon={<KeyRound size={16} />}
                onClick={handleChangePassword} disabled={changingPw}>
                {changingPw ? 'Changing…' : 'Change Password'}
              </Button>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
