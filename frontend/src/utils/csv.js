/**
 * Downloads rows as a CSV file that opens cleanly in Excel (UTF-8 BOM, quoted cells).
 * columns: [{ label: 'Name', value: (row) => row.name }]
 */
export const downloadCsv = (filename, rows, columns) => {
  const cell = (v) => {
    if (v === null || v === undefined) return ''
    const s = String(v)
    // Neutralise spreadsheet formulas in user-entered text
    const safe = /^[=+\-@]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  const lines = [columns.map(c => cell(c.label)).join(',')]
  rows.forEach(r => lines.push(columns.map(c => cell(c.value(r))).join(',')))
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
