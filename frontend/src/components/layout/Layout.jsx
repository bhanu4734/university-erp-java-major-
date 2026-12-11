import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Box, Drawer, AppBar, Toolbar, Typography, IconButton,
         List, ListItem, ListItemButton, ListItemIcon, ListItemText,
         Avatar, Menu, MenuItem, Divider, Badge, Tooltip } from '@mui/material'
import { Menu as MenuIcon, Bell, ChevronRight, LogOut, User, Search } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { getNavItems } from './navConfig'
import { notificationsAPI } from '../../services/api'
import CommandPalette from './CommandPalette'

const DRAWER_WIDTH = 260

export default function Layout() {
    const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  const [mobileOpen,  setMobileOpen]  = useState(false)
  const [anchorEl,    setAnchorEl]    = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [searchOpen,  setSearchOpen]  = useState(false)

  // Ctrl/Cmd + K opens the quick search from anywhere
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const navItems = getNavItems(user?.role)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {
    if (!user) return
    const fetchCount = () => {
      notificationsAPI.getUnreadCount()
        .then(r => setUnreadCount(r.data.data || 0))
        .catch(() => {})
    }
    fetchCount()
    const interval = setInterval(fetchCount, 15000)
    return () => clearInterval(interval)
  }, [user, location.pathname])

  // A plain element, not a component defined inside Layout (that remounted the sidebar on every render)
  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Logo */}
      <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid #F1F5F9' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            width: 36, height: 36, borderRadius: '10px',
            background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1rem' }}>U</Typography>
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: '#111827', lineHeight: 1.2 }}>
              University ERP
            </Typography>
            <Typography sx={{ fontSize: '0.7rem', color: '#6B7280', fontWeight: 500 }}>
              Academic Management
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* User card */}
      <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid #F1F5F9' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5,
                   bgcolor: '#F8FAFC', borderRadius: '12px', p: 1.5 }}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: '#2563EB', fontSize: '0.85rem', fontWeight: 600 }}>
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </Avatar>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography sx={{ fontWeight: 600, fontSize: '0.85rem', color: '#111827',
                              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography sx={{ fontSize: '0.7rem', color: '#6B7280', textTransform: 'capitalize' }}>
              {user?.role?.toLowerCase()}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Nav */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1.5, px: 1.5 }}>
        <List disablePadding>
          {navItems.map((item) => {
            const Icon    = item.icon
            const active  = location.pathname === item.path ||
                            location.pathname.startsWith(item.path + '/')
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => { navigate(item.path); setMobileOpen(false) }}
                  sx={{
                    borderRadius: '10px',
                    py: 1, px: 1.5,
                    bgcolor: active ? '#EEF2FF' : 'transparent',
                    color:   active ? '#2563EB' : '#6B7280',
                    '&:hover': { bgcolor: active ? '#EEF2FF' : '#F8FAFC', color: '#2563EB' },
                    transition: 'all 0.15s ease',
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                    <Icon size={18} strokeWidth={active ? 2.5 : 2} />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: active ? 600 : 500 }}
                  />
                  {active && <ChevronRight size={14} />}
                </ListItemButton>
              </ListItem>
            )
          })}
        </List>
      </Box>

      {/* Logout */}
      <Box sx={{ p: 2, borderTop: '1px solid #F1F5F9' }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{ borderRadius: '10px', py: 1, px: 1.5, color: '#EF4444',
                '&:hover': { bgcolor: '#FEF2F2' } }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
            <LogOut size={18} />
          </ListItemIcon>
          <ListItemText primary="Logout"
            primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }} />
        </ListItemButton>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F8FAFC' }}>
      {/* Desktop Sidebar */}
      <Drawer variant="permanent" sx={{
        width: DRAWER_WIDTH, flexShrink: 0, display: { xs: 'none', md: 'block' },
        '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box',
          border: 'none', boxShadow: '1px 0 0 #F1F5F9', bgcolor: '#fff' },
      }}>
        {drawerContent}
      </Drawer>

      {/* Mobile Sidebar */}
      <Drawer variant="temporary" open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, bgcolor: '#fff' } }}>
        {drawerContent}
      </Drawer>

      {/* Main */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top bar */}
        <AppBar position="sticky" elevation={0} sx={{
          bgcolor: '#fff', borderBottom: '1px solid #F1F5F9', color: '#111827',
        }}>
          <Toolbar sx={{ gap: 1, minHeight: '64px !important' }}>
            <IconButton onClick={() => setMobileOpen(true)} sx={{ display: { md: 'none' } }}>
              <MenuIcon size={20} />
            </IconButton>

            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                {navItems.find(i => location.pathname.startsWith(i.path))?.label || 'Dashboard'}
              </Typography>
            </Box>

            <Box component="button" type="button" onClick={() => setSearchOpen(true)}
              sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1, px: 1.5, py: 0.8, mr: 0.5,
                minWidth: 240, border: '1px solid #E2E8F0', borderRadius: '10px', bgcolor: '#F8FAFC', cursor: 'pointer',
                font: 'inherit', color: '#94A3B8', fontSize: '0.84rem', transition: 'all .15s',
                '&:hover': { borderColor: '#A5B4FC', bgcolor: '#fff' } }}>
              <Search size={15} />
              <span>{user?.role === 'ADMIN' ? 'Search students, faculty…' : 'Search…'}</span>
              <Box component="span" sx={{ ml: 'auto', fontSize: '0.68rem', border: '1px solid #E2E8F0', borderRadius: '6px',
                px: 0.75, py: 0.1, bgcolor: '#fff' }}>Ctrl K</Box>
            </Box>
            <IconButton onClick={() => setSearchOpen(true)} sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
              <Search size={20} />
            </IconButton>

            <Tooltip title="Notifications">
              <IconButton onClick={() => navigate(user?.role === 'ADMIN'
                ? '/admin/notifications' : user?.role === 'FACULTY'
                ? '/faculty/notifications' : '/student/notifications')}>
                <Badge badgeContent={unreadCount} color="error" sx={{ '& .MuiBadge-badge': { fontSize: '0.65rem', height: 18, minWidth: 18 } }}>
                  <Bell size={20} />
                </Badge>
              </IconButton>
            </Tooltip>

            <Tooltip title="Account">
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
                <Avatar sx={{ width: 34, height: 34, bgcolor: '#2563EB', fontSize: '0.8rem', fontWeight: 600 }}>
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </Avatar>
              </IconButton>
            </Tooltip>

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              PaperProps={{ sx: { borderRadius: '14px', mt: 1, minWidth: 200,
                boxShadow: '0 10px 40px rgba(0,0,0,0.12)' } }}>
              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  {user?.firstName} {user?.lastName}
                </Typography>
                <Typography sx={{ fontSize: '0.8rem', color: '#6B7280' }}>{user?.email}</Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => { setAnchorEl(null); navigate(`/${user?.role?.toLowerCase()}/profile`) }}
                sx={{ py: 1.2, gap: 1.5, fontSize: '0.875rem' }}>
                <User size={16} /> Profile
              </MenuItem>
              <Divider />
              <MenuItem onClick={() => { setAnchorEl(null); handleLogout() }}
                sx={{ py: 1.2, gap: 1.5, fontSize: '0.875rem', color: '#EF4444' }}>
                <LogOut size={16} /> Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} role={user?.role} />

        {/* Page content */}
        <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 }, overflow: 'auto' }}>
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </Box>
      </Box>
    </Box>
  )
}
