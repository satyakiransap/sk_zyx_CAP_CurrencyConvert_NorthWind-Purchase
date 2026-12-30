# CurrencyConvert NorthWind Purchase

A SAP CAP (Node.js) app for overseas purchase requests. It converts request totals to AUD, checks suppliers against NorthWind and runs a submit/approve/reject workflow. It runs locally, with no SAP BTP account needed.

## Architecture

```
  Browser (Fiori preview)        VS Code REST Client
            \                          /
             v        OData V4        v
  +------------------------------------------------+
  |  CAP Node.js app (localhost:4004)              |
  |                                                |
  |  app/  Fiori Elements annotations              |
  |  srv/  PurchaseService                         |
  |        - roles: Requester, Approver            |
  |        - validation, totals, AUD conversion    |
  |        - submit / approve / reject             |
  |  db/   PurchaseRequests, Items                 |
  +-------+-------------------+--------------------+
          |                   |                  |
          v                   v                  v
   SQLite (in memory)   Frankfurter API    NorthWind OData
                        (exchange rates)     (suppliers)
```

## Workflow

`Draft -> Submitted -> Approved | Rejected`

Only drafts can be changed.

## Prerequisites

- Node.js 24 LTS
- `npm install -g @sap/cds-dk` (CAP 10)
- Internet access for the two public APIs and the Fiori preview

## Run

```bash
npm install
cds watch
```

Open http://localhost:4004 and click **Fiori preview** next to PurchaseRequests.

## Local test users

| User | Password | Can do |
|---|---|---|
| requester | requester | Read, create, update, delete, submit |
| approver | approver | Read, approve, reject |

These are mocked users for local development only.

## Project layout

| Path | Contents |
|---|---|
| `db/` | Data model and sample CSV data |
| `srv/` | Service definition, handlers, imported NorthWind model |
| `app/` | UI annotations |
| `test/` | HTTP requests and automated tests |

## Test

```bash
node --test
```

Manual calls are in `test/requests.http` (VS Code REST Client extension).

## Notes

- The SAP Cloud SDK packages are installed because NorthWind replies came back as a raw stream without them.
- Data is held in memory and resets when the server restarts.
- The sample CSV requests have no AUD amount, so they cannot be submitted until updated with their items.