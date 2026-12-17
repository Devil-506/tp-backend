const express = require('express')
const cors = require('cors')
const fs = require('node:fs/promises')
const path = require('node:path')

function createApp(file = path.join(__dirname, 'data/qc_records.json')) {
  const app = express()
  app.disable('x-powered-by')
  app.use(cors({origin: /^http:\/\/(localhost|127\.0\.0\.1):(5173|4173)$/}))
  app.use(express.json({limit:'4kb'}))
  const read = async () => JSON.parse(await fs.readFile(file, 'utf8'))
  let pending = Promise.resolve()
  app.get('/api/qc', async (req,res,next) => {
    try { res.json(await read()) } catch (error) { next(error) }
  })
  app.post('/api/qc', async (req,res,next) => {
    const {kv, ma} = req.body || {}
    const validMeasurement = n => (typeof n === 'number' ||
      (typeof n === 'string' && /^\d+(?:\.\d+)?$/.test(n.trim()))) &&
      Number.isFinite(Number(n)) && Number(n) > 0
    if (![kv,ma].every(validMeasurement)) {
      return res.status(400).json({error:'Expected positive kV and mA values'})
    }
    const result = kv >= 40 && kv <= 120 && ma >= 50 && ma <= 500 ? 'PASS' : 'FAIL'
    const record = {kv:Number(kv),ma:Number(ma),result,timestamp:Date.now()}
    // Serialize writes in this single process. Readers always see a complete file.
    const save = pending.then(async () => {
      const records = await read()
      records.push(record)
      await fs.writeFile(file+'.tmp', JSON.stringify(records,null,2))
      await fs.rename(file+'.tmp',file)
    })
    pending = save.catch(() => {})
    try { await save; res.status(201).json({success:true,record}) } catch (error) { next(error) }
  })
  const dist = process.env.FRONTEND_DIST || path.resolve(__dirname,'../tp-frontend/dist')
  app.use(express.static(dist))
  app.use((error,req,res,next) => {
    res.status(error.status || 500).json({error:error.status ? 'Invalid request' : 'Storage error'})
  })
  return app
}
module.exports = createApp
if (require.main === module) {
  createApp(process.env.QC_FILE).listen(5000,'127.0.0.1',()=>console.log('http://127.0.0.1:5000'))
}
