# سيستم مارس

نظام إدارة Mars Business Solutions: العملاء والعقود، المهام، المحتوى والتصوير، الإعلانات، المبيعات، الحسابات والفواتير، المرتبات والإجازات.

Next.js + Postgres. Pages are rendered on the server, and every change goes through a server action in `src/actions`, which checks the person's permission first.

| Where | What |
| --- | --- |
| `db/` | Schema and starting data. New files run once, in order, on every start. Never edit one that is already live. |
| `src/lib/words.ts` | Labels, permissions, stages, dates (Cairo time), money |
| `src/lib/work.ts` | Who may see what, invoice state, account balances |
| `src/actions/` | Everything that changes data |
| `src/app/(app)/` | Signed-in pages |
| `src/app/c`, `src/app/i` | A client's page and invoice, opened by a secret link |

Rules worth knowing:

- `entries` is the only book of money. Rows are cancelled, never deleted. Clients' ad money, capital and the owner's drawings change balances but not profit.
- The month's work is made from `contract_items`. Running it again adds only what is missing.
- Content can't pass the internal review without the `approve` permission.

## Run

```sh
export DATABASE_URL=postgres://...
npm ci && npm run migrate && npm run build && npm start
npm run invite -- mars      # one-time link for the owner to set a password
```

`npm test` needs an **empty** database, a running app, `BASE_URL`, `INVITE` and Playwright.

The data lives in the Supabase project "Mars Business Solutions", in its own schema `erp`, owned by the role `mars_erp`. Supabase's web API can't see that schema. `DATABASE_URL` goes through the session pooler (port 5432) with `sslmode=verify-full&sslrootcert=certs/supabase-ca.crt`.

Live on Ample as `mars-erp`: build `npm run build`, start `npm run migrate && npm start`.
