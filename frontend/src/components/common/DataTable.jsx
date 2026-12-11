import { useEffect, useRef, useState } from 'react'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TablePagination, TableSortLabel, TextField, InputAdornment,
  Paper, Typography, Skeleton } from '@mui/material'
import { Search } from 'lucide-react'

export default function DataTable({
  columns, rows, loading = false, total = 0,
  page, rowsPerPage, onPageChange, onRowsPerPageChange,
  onSearch, searchPlaceholder = 'Search…',
  orderBy, order, onSort,
  actions, emptyMessage = 'No records found', initialSearch = '',
}) {
  const [searchVal, setSearchVal] = useState(initialSearch)
  // A search opened from a link (e.g. global search ?q=) fills the box
  useEffect(() => { setSearchVal(initialSearch) }, [initialSearch])
  const timer = useRef(null)

  // Debounced: wait for the user to stop typing instead of firing a request per keystroke
  const handleSearch = (v) => {
    setSearchVal(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onSearch?.(v.trim()), 350)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Paper sx={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid #F1F5F9',
      boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
      {/* Toolbar */}
      {(onSearch || actions) && (
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5,
          borderBottom: '1px solid #F1F5F9', flexWrap: 'wrap' }}>
          {onSearch && (
            <TextField size="small" placeholder={searchPlaceholder}
              value={searchVal} onChange={(e) => handleSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={16} color="#9CA3AF" />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: '0.875rem' } }}
            />
          )}
          <Box sx={{ flex: 1 }} />
          {actions}
        </Box>
      )}

      <TableContainer>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell key={col.id} align={col.align || 'left'}
                  sx={{ minWidth: col.minWidth, width: col.width }}>
                  {col.sortable && onSort
                    ? <TableSortLabel active={orderBy === col.id}
                        direction={orderBy === col.id ? order : 'asc'}
                        onClick={() => onSort(col.id)}>
                        {col.label}
                      </TableSortLabel>
                    : col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {columns.map((col) => (
                      <TableCell key={col.id}>
                        <Skeleton variant="text" height={20} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : rows.length === 0
              ? <TableRow>
                  <TableCell colSpan={columns.length} align="center" sx={{ py: 6 }}>
                    <Typography sx={{ color: '#9CA3AF', fontSize: '0.9rem' }}>
                      {emptyMessage}
                    </Typography>
                  </TableCell>
                </TableRow>
              : rows.map((row, idx) => (
                  <TableRow key={row.id ?? idx} hover
                    sx={{ '&:hover': { bgcolor: '#FAFAFA' }, transition: 'background 0.1s' }}>
                    {columns.map((col) => (
                      <TableCell key={col.id} align={col.align || 'left'}>
                        {col.render ? col.render(row) : row[col.id]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
            }
          </TableBody>
        </Table>
      </TableContainer>

      {onPageChange && (
        <TablePagination
          component="div"
          count={total}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, p) => onPageChange(p)}
          onRowsPerPageChange={(e) => onRowsPerPageChange(+e.target.value)}
          rowsPerPageOptions={[5, 10, 25, 50]}
          sx={{ borderTop: '1px solid #F1F5F9', '& .MuiTablePagination-toolbar': { fontSize: '0.85rem' } }}
        />
      )}
    </Paper>
  )
}
