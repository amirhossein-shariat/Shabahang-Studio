/* Checks the audit log hash chain. Run after a restore or whenever tampering is suspected. Exit code 1 = broken chain. */
import { pool } from "../src/server/db.ts";
import { verifyAuditChain } from "../src/server/audit.ts";

const r = await verifyAuditChain();
console.log(r.ok ? `audit chain OK (${r.rows} rows)` : `AUDIT CHAIN BROKEN at row ${r.badId} (of ${r.rows})`);
await pool().end();
process.exit(r.ok ? 0 : 1);
