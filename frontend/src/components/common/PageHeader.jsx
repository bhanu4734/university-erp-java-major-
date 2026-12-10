import { Box, Typography, Breadcrumbs, Link } from '@mui/material'
import { ChevronRight } from 'lucide-react'

export default function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs && (
        <Breadcrumbs separator={<ChevronRight size={14} color="#9CA3AF" />}
          sx={{ mb: 0.5 }}>
          {breadcrumbs.map((b, i) =>
            i < breadcrumbs.length - 1
              ? <Link key={b.label} href={b.href} underline="hover"
                  sx={{ fontSize: '0.8rem', color: '#6B7280', fontWeight: 500 }}>{b.label}</Link>
              : <Typography key={b.label} sx={{ fontSize: '0.8rem', color: '#111827', fontWeight: 600 }}>
                  {b.label}
                </Typography>
          )}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ mt: 0.5, color: '#6B7280', fontSize: '0.9rem' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {actions && <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>{actions}</Box>}
      </Box>
    </Box>
  )
}
