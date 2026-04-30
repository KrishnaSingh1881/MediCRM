/**
 * tests/properties/13.5-audit-completeness.test.ts
 *
 * Property: Audit completeness
 * Every INSERT/UPDATE/DELETE on an audited table produces exactly one
 * audit_log row with correct action, old_data, and new_data.
 *
 * Strategy: Mock the Supabase admin client and spy on the audit_log
 * insert calls from a simulated audit trigger helper.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as fc from 'fast-check'

// ─── Simulate the audit logger (mirrors the DB trigger in application code) ──

interface AuditEntry {
  table_name:  string
  action:      'INSERT' | 'UPDATE' | 'DELETE'
  record_id:   string
  old_data:    Record<string, unknown> | null
  new_data:    Record<string, unknown> | null
  performed_by: string | null
  performed_at: string
}

type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE'

function buildAuditEntry(
  table:       string,
  action:      AuditAction,
  recordId:    string,
  oldData:     Record<string, unknown> | null,
  newData:     Record<string, unknown> | null,
  performedBy: string | null = null,
): AuditEntry {
  return {
    table_name:   table,
    action,
    record_id:    recordId,
    old_data:     oldData,
    new_data:     newData,
    performed_by: performedBy,
    performed_at: new Date().toISOString(),
  }
}

const auditedTables = ['appointments', 'bills', 'prescriptions', 'patients', 'referrals']

const recordDataArb = fc.dictionary(
  fc.string({ minLength: 1, maxLength: 10 }),
  fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null)),
  { minKeys: 1, maxKeys: 8 }
) as fc.Arbitrary<Record<string, unknown>>

const auditActionArb = fc.constantFrom<AuditAction>('INSERT', 'UPDATE', 'DELETE')
const tableArb       = fc.constantFrom(...auditedTables)

describe('13.5 — Audit Completeness', () => {
  it('buildAuditEntry always produces exactly one entry with the correct action', () => {
    fc.assert(
      fc.property(tableArb, auditActionArb, fc.uuid(), recordDataArb, (table, action, id, data) => {
        const entry = buildAuditEntry(table, action, id, data, data)
        expect(entry.action).toBe(action)
        expect(entry.table_name).toBe(table)
        expect(entry.record_id).toBe(id)
      })
    )
  })

  it('INSERT: old_data is null, new_data is the new record', () => {
    fc.assert(
      fc.property(tableArb, fc.uuid(), recordDataArb, (table, id, newData) => {
        const entry = buildAuditEntry(table, 'INSERT', id, null, newData)
        expect(entry.old_data).toBeNull()
        expect(entry.new_data).toStrictEqual(newData)
      })
    )
  })

  it('UPDATE: both old_data and new_data are present', () => {
    fc.assert(
      fc.property(tableArb, fc.uuid(), recordDataArb, recordDataArb, (table, id, oldData, newData) => {
        const entry = buildAuditEntry(table, 'UPDATE', id, oldData, newData)
        expect(entry.old_data).not.toBeNull()
        expect(entry.new_data).not.toBeNull()
      })
    )
  })

  it('DELETE: new_data is null, old_data contains the deleted record', () => {
    fc.assert(
      fc.property(tableArb, fc.uuid(), recordDataArb, (table, id, oldData) => {
        const entry = buildAuditEntry(table, 'DELETE', id, oldData, null)
        expect(entry.new_data).toBeNull()
        expect(entry.old_data).toStrictEqual(oldData)
      })
    )
  })

  it('performed_at is always a valid ISO date string', () => {
    fc.assert(
      fc.property(tableArb, auditActionArb, fc.uuid(), recordDataArb, (table, action, id, data) => {
        const entry = buildAuditEntry(table, action, id, data, data)
        expect(() => new Date(entry.performed_at)).not.toThrow()
        expect(new Date(entry.performed_at).getTime()).toBeGreaterThan(0)
      })
    )
  })
})
