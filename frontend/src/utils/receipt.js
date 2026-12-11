// Printable fee receipt, opened in a new window so the student or the Accounts Office can
// print it or save it as PDF from the browser's print dialog.

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const METHOD = { UPI: 'UPI', CARD: 'Debit / Credit card', NET_BANKING: 'Net banking', CASH: 'Cash',
  CHEQUE: 'Cheque', BANK_TRANSFER: 'Bank transfer (NEFT/RTGS)' }

/** Indian-system amount in words, e.g. 2500 -> "Two Thousand Five Hundred Rupees Only". */
export const amountInWords = (amount) => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
    'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const two = (n) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`)
  const three = (n) => `${n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : ''}${n % 100 ? two(n % 100) : ''}`
  let n = Math.floor(Number(amount) || 0)
  const paise = Math.round(((Number(amount) || 0) - n) * 100)
  if (n === 0 && paise === 0) return 'Zero Rupees Only'
  const parts = []
  const crore = Math.floor(n / 10000000); n %= 10000000
  const lakh = Math.floor(n / 100000); n %= 100000
  const thousand = Math.floor(n / 1000); n %= 1000
  if (crore) parts.push(`${two(crore)} Crore`)
  if (lakh) parts.push(`${two(lakh)} Lakh`)
  if (thousand) parts.push(`${two(thousand)} Thousand`)
  if (n) parts.push(three(n))
  return `${parts.join(' ')} Rupees${paise ? ` and ${two(paise)} Paise` : ''} Only`
}

export const openReceipt = (p) => {
  const w = window.open('', '_blank', 'width=820,height=900')
  if (!w) return false
  const paidAt = p.paidAt ? new Date(p.paidAt) : new Date()
  const ok = p.status === 'SUCCESS'
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Receipt ${esc(p.transactionRef)}</title>
<style>
  *{box-sizing:border-box} body{margin:0;background:#F1F5F9;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0F172A}
  .page{max-width:720px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,.08)}
  .head{background:linear-gradient(135deg,#312E81,#4F46E5 60%,#2563EB);color:#fff;padding:28px 36px;display:flex;justify-content:space-between;align-items:center}
  .head h1{margin:0;font-size:20px;letter-spacing:-.01em} .head p{margin:4px 0 0;opacity:.8;font-size:12px}
  .badge{padding:6px 14px;border-radius:99px;font-weight:700;font-size:12px;background:${ok ? '#DCFCE7' : '#FEE2E2'};color:${ok ? '#166534' : '#991B1B'}}
  .body{padding:28px 36px} h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#64748B;margin:24px 0 10px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 28px} .k{font-size:11px;color:#64748B} .v{font-size:14px;font-weight:600;margin-top:2px}
  .amount{margin-top:22px;border:1px dashed #C7D2FE;background:#EEF2FF;border-radius:12px;padding:18px 20px;display:flex;justify-content:space-between;align-items:center}
  .amount .big{font-size:28px;font-weight:800;color:#312E81} .words{font-size:12px;color:#475569;margin-top:4px}
  table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px} td{padding:9px 0;border-bottom:1px solid #F1F5F9} td:last-child{text-align:right;font-weight:600}
  .foot{padding:18px 36px 28px;font-size:11px;color:#64748B;display:flex;justify-content:space-between;gap:20px}
  .mono{font-family:ui-monospace,Consolas,monospace}
  .actions{text-align:center;margin:0 0 24px} .actions button{background:#0F172A;color:#fff;border:0;border-radius:10px;padding:10px 22px;font-weight:600;cursor:pointer;margin:0 6px}
  .actions button.sec{background:#E2E8F0;color:#0F172A}
  @media print{body{background:#fff}.page{box-shadow:none;margin:0;max-width:none;border-radius:0}.actions{display:none}}
</style></head><body>
<div class="page">
  <div class="head">
    <div><h1>University ERP · Fee Receipt</h1><p>Accounts Office · Computer-generated receipt</p></div>
    <span class="badge">${ok ? 'PAYMENT SUCCESSFUL' : 'PAYMENT FAILED'}</span>
  </div>
  <div class="body">
    <div class="grid">
      <div><div class="k">Receipt / Transaction no.</div><div class="v mono">${esc(p.transactionRef)}</div></div>
      <div><div class="k">Date &amp; time</div><div class="v">${esc(paidAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}</div></div>
    </div>
    <h2>Student</h2>
    <div class="grid">
      <div><div class="k">Name</div><div class="v">${esc(p.studentName)}</div></div>
      <div><div class="k">Roll number</div><div class="v mono">${esc(p.rollNumber)}</div></div>
      <div><div class="k">Department</div><div class="v">${esc(p.department || '—')}</div></div>
      <div><div class="k">Email</div><div class="v">${esc(p.email || '—')}</div></div>
    </div>
    <h2>Payment</h2>
    <table>
      <tr><td>${esc(p.feeType || 'Fee')} · Semester ${esc(p.semester)}</td><td>${money(p.feeAmount)}</td></tr>
      <tr><td>Paid via</td><td>${esc(METHOD[p.method] || p.method)}${p.channel === 'ONLINE' ? ' (online)' : ' (Accounts Office)'}</td></tr>
      <tr><td>Payer details</td><td>${esc(p.payerDetail || '—')}</td></tr>
      ${ok ? `<tr><td>Balance remaining on this fee</td><td>${money(p.feeBalance)}</td></tr>`
           : `<tr><td>Reason</td><td>${esc(p.failureReason || 'Declined')}</td></tr>`}
    </table>
    <div class="amount">
      <div><div class="k">${ok ? 'Amount received' : 'Amount attempted'}</div><div class="words">${esc(amountInWords(p.amount))}</div></div>
      <div class="big">${money(p.amount)}</div>
    </div>
  </div>
  <div class="foot">
    <div>This receipt is generated electronically and does not need a signature.<br>
      Keep it for your records. Quote the receipt number in any query to the Accounts Office.</div>
    <div style="text-align:right;white-space:nowrap">Printed ${esc(new Date().toLocaleDateString('en-IN'))}</div>
  </div>
</div>
<div class="actions"><button onclick="window.print()">Print / Save as PDF</button><button class="sec" onclick="window.close()">Close</button></div>
</body></html>`)
  w.document.close()
  return true
}
