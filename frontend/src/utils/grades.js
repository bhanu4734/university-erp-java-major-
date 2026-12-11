// 10-point grade scale used by the university (matches the grade bands in MarksService).
export const GRADE_POINTS = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, F: 0 }

/**
 * SGPA per semester and overall CGPA, weighted by course credits
 * (courses without credits count as 3).
 * Returns { bySemester: [{ semester, sgpa, credits, courses }], cgpa, credits }.
 */
export const gpaSummary = (marks = []) => {
  const sems = {}
  marks.forEach(m => {
    if (!m.grade || GRADE_POINTS[m.grade] === undefined || !m.semester) return
    const c = m.courseCredits || 3
    const s = (sems[m.semester] ||= { semester: m.semester, points: 0, credits: 0, courses: 0 })
    s.points += GRADE_POINTS[m.grade] * c
    s.credits += c
    s.courses += 1
  })
  const bySemester = Object.values(sems).sort((a, b) => a.semester - b.semester)
    .map(s => ({ semester: s.semester, sgpa: +(s.points / s.credits).toFixed(2), credits: s.credits, courses: s.courses }))
  const totalPts = Object.values(sems).reduce((a, s) => a + s.points, 0)
  const totalCr = Object.values(sems).reduce((a, s) => a + s.credits, 0)
  return { bySemester, cgpa: totalCr ? +(totalPts / totalCr).toFixed(2) : null, credits: totalCr }
}

/** Common Indian conversion: percentage ≈ (CGPA - 0.75) × 10 */
export const cgpaToPercent = (cgpa) => (cgpa == null ? null : Math.max(0, +((cgpa - 0.75) * 10).toFixed(1)))

export const classification = (cgpa) => {
  if (cgpa == null) return ''
  if (cgpa >= 8.5) return 'First Class with Distinction'
  if (cgpa >= 6.5) return 'First Class'
  if (cgpa >= 5.5) return 'Second Class'
  if (cgpa >= 5) return 'Pass Class'
  return 'Below pass'
}
