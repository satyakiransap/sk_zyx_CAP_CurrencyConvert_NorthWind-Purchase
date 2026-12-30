import cds from '@sap/cds'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { GET, POST, PATCH } = cds.test(import.meta.dirname + '/..')
const base = '/odata/v4/purchase/PurchaseRequests'

const as = user => ({
  auth: { username: user, password: user },
  validateStatus: () => true   // return 4xx instead of throwing
})

describe('Purchase workflow', () => {
  let id

  it('rejects anonymous users', async () => {
    const res = await GET(base, { validateStatus: () => true })
    assert.equal(res.status, 401)
  })

  it('creates a draft with a total', async () => {
    const res = await POST(base, {
      title: 'Test', currency_code: 'AUD',
      items: [{ product: 'Pen', quantity: 3, unitPrice: 10 }]
    }, as('requester'))
    assert.equal(res.status, 201)
    assert.equal(Number(res.data.amountAUD), 30)
    id = res.data.ID
  })

  it('lets only the requester submit', async () => {
    const url = `${base}(${id})/PurchaseService.submit`
    assert.equal((await POST(url, {}, as('approver'))).status, 403)
    assert.equal((await POST(url, {}, as('requester'))).status, 200)
  })

  it('lets only the approver approve', async () => {
    const url = `${base}(${id})/PurchaseService.approve`
    assert.equal((await POST(url, {}, as('requester'))).status, 403)
    assert.equal((await POST(url, {}, as('approver'))).status, 200)
  })

  it('blocks changes after approval', async () => {
    const res = await PATCH(`${base}(${id})`, { title: 'Changed' }, as('requester'))
    assert.equal(res.status, 409)
  })
})