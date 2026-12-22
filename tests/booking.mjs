import assert from 'node:assert/strict'

// Run only against an empty, disposable local Wrangler registry.
const base = 'http://localhost:8792'
function reserve(visitor, time, day = '2027-01-01') {
  return fetch(base + '/api/queue?' + new URLSearchParams({day,time}), {
    method:'POST', headers:{'X-Visitor':visitor, Origin:base},redirect:'error'
  })
}
const visitors = Array.from({length:20}, () => crypto.randomUUID())
const responses = await Promise.all(visitors.map(id => reserve(id,'13:30')))
assert.equal(responses.filter(r => r.ok).length,1)
assert.equal(responses.filter(r => r.status===409).length,19)
const winner = visitors[responses.findIndex(r => r.ok)]
assert.equal((await reserve(winner,'13:30')).status,200)
assert.equal((await reserve(winner,'14:00')).status,409)
assert.equal((await reserve(winner,'13:31')).status,400)
assert.equal((await reserve(winner,'13:30','2026-12-31')).status,400)
assert.equal((await reserve(winner,'13:30','2027-02-29')).status,400)
const other = visitors.find(v => v!==winner)
assert.equal((await reserve(other,'13:30','2027-01-02')).status,200)
console.log('Booking checks passed')
