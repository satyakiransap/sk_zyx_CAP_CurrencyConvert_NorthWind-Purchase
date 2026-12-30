import cds from '@sap/cds'

const round2 = n => Math.round(n * 100) / 100

export default class PurchaseService extends cds.ApplicationService {
  async init() {
    const { PurchaseRequests, Suppliers } = this.entities
    const fx = await cds.connect.to('FrankfurterAPI')
    const northwind = await cds.connect.to('Northwind')
    console.log('>>> Step 5 handlers registered')

    // Suppliers come from NorthWind
    this.on('READ', Suppliers, req => northwind.run(req.query))

    // Validate the supplier and copy its name
    this.before(['CREATE', 'UPDATE'], PurchaseRequests, async req => {
      delete req.data.supplierName
      const id = req.data.supplierID
      if (id == null) return

      let supplier
      try {
        supplier = await northwind.run(
          SELECT.one.from(Suppliers).columns('CompanyName').where({ SupplierID: id })
        )
      } catch (e) {
        console.error('NorthWind call failed:', e.message)
        return req.reject(502, 'Could not reach the supplier service')
      }

      if (!supplier) return req.reject(400, `Supplier ${id} does not exist`)
      req.data.supplierName = supplier.CompanyName
    })

    // Validate items, total them and convert to AUD
    this.before(['CREATE', 'UPDATE'], PurchaseRequests, async req => {
      const data = req.data
      const isCreate = req.event === 'CREATE'

      delete data.totalAmount
      delete data.exchangeRate
      delete data.rateDate
      delete data.amountAUD

      if (isCreate) data.status = 'Draft'

      if (isCreate || data.items) {
        if (!data.items?.length) return req.reject(400, 'Add at least one item')

        let total = 0
        for (const [i, item] of data.items.entries()) {
          const qty = Number(item.quantity)
          const price = Number(item.unitPrice)
          if (!(qty > 0) || !(price > 0))
            return req.reject(400, `Item ${i + 1}: quantity and unitPrice must be greater than 0`)
          total += qty * price
        }
        data.totalAmount = round2(total)
      }

      if (!isCreate && !data.items && !data.currency_code) return

      const old = isCreate ? {} : await SELECT.one.from(PurchaseRequests).where({ ID: data.ID })
      const currency = data.currency_code ?? old?.currency_code
      const total = data.totalAmount ?? old?.totalAmount

      if (!currency) return req.reject(400, 'currency_code is required')
      if (total == null) return

      let rate = 1
      let date = new Date().toISOString().slice(0, 10)

      if (currency !== 'AUD') {
        try {
          const res = await fx.get(`/v2/rate/${encodeURIComponent(currency)}/AUD`)
          rate = res.rate
          date = res.date
        } catch (e) {
          console.error('Frankfurter call failed:', e.message)
          return req.reject(502, `Could not get the ${currency} to AUD rate`)
        }
      }

      data.exchangeRate = rate
      data.rateDate = date
      data.amountAUD = round2(Number(total) * rate)
    })


    // Clients cant set workflow fields, and only DRAFTS can be changed
    this.before(['CREATE', 'UPDATE', 'DELETE'], PurchaseRequests, async req => {
        delete req.data.rejectionReason
        if (req.event === 'CREATE') return
        delete req.data.status

        const row = await SELECT.one.from(PurchaseRequests).columns('status').where({ ID: req.data.ID })
        if (row && row.status !== 'Draft') 
            return req.reject(409, `A ${row.status} request cannot be changed`)

    })

    // Stop direct item edits, which would skip totals and status checks
    this.before(['CREATE', 'UPDATE', 'DELETE'], 'Items', req => 
       req.reject(405, 'Change items through the purchase request'))

        const changeStatus = async (req, from, to, extra = {}) => {
        const row = await SELECT.one.from(req.subject)
        if (!row) return req.reject(404, 'Request not found')
        if (row.status !== from) 
            return req.reject(409, `Only ${from} requests can do this. Current status: ${row.status}`)

        await UPDATE(req.subject).with({status: to, ...extra})
            return SELECT.one.from(req.subject)
    }

    this.on('submit', 'PurchaseRequests', req => changeStatus(req, 'Draft', 'Submitted'))
    this.on('approve', 'PurchaseRequests', req => changeStatus(req, 'Submitted', 'Approved'))
    this.on('reject', 'PurchaseRequests', req => changeStatus(req, 'Submitted', 'Rejected', 
                                                {rejectionReason: req.data.rejectionReason}))


    return super.init()
  }
}