const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const createApp = require('./server')

test('QC API rejects malformed inputs and preserves concurrent writes', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'qc-test-'))
  const file = path.join(dir, 'records.json')
  await fs.writeFile(file, '[]')
  const server = createApp(file).listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await fs.rm(dir, {recursive: true, force: true})
  })
  const url = 'http://127.0.0.1:' + server.address().port + '/api/qc'
  const post = body => fetch(url, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)})
  for (const kv of [null, true, [], '0x50', '1e2', ' ', 0, -1, 'Infinity']) {
    const r = await post({kv, ma:100})
    assert.equal(r.status, 400, String(kv))
    await r.json()
  }
  const malformed = await fetch(url, {method:'POST', headers:{'content-type':'application/json'}, body:'{'})
  assert.equal(malformed.status, 400)
  await malformed.json()
  const requests = Array.from({length:24}, (_,i) => post({kv:70+i,ma:'100',result:'FAIL'}))
  const responses = await Promise.all(requests)
  for (const r of responses) {
    assert.equal(r.status,201)
    assert.equal((await r.json()).record.result,'PASS')
  }
  const res = await fetch(url)
  const records = await res.json()
  assert.equal(records.length,24)
  assert.equal(new Set(records.map(r => r.kv)).size,24)
  assert.deepEqual(JSON.parse(await fs.readFile(file,'utf8')),records)
})
