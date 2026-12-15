import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { readArSource } from '../lib/core/source.js'
import { ingestArCsv } from '../lib/core/ar.js'

test('GBK ledgers decode as a fallback when the bytes are not valid UTF-8', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-ar-gbk-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const header = 'customer,invoice_no,invoice_date,due_date,amount_cents,currency,paid_cents\n'
  const gbkCustomer = Buffer.from([0xbc, 0xd7, 0xb9, 0xab, 0xcb, 0xbe])
  const file = path.join(dir, 'gbk.csv')
  await writeFile(file, Buffer.concat([Buffer.from(header), gbkCustomer, Buffer.from(',INV-1,2026-05-01,2026-06-01,10000,CNY,0\n')]))
  const text = await readArSource(file)
  assert.equal(ingestArCsv(text).customers[0], '甲公司')
})
