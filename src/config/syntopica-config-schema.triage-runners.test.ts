import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { selectTriageRefiner } from '../harvest/triage/select-triage-refiner.ts'
import { selectTriageRunner } from '../harvest/triage/select-triage-runner.ts'

const SCHEMA = JSON.parse(
  readFileSync(
    join(import.meta.dirname, '../../schema/syntopica-config.schema.json'),
    'utf8',
  ),
) as {
  properties: {
    runners: { properties: Record<string, { enum: (string | null)[] }> }
  }
}

// Null and `manual` both mean unconfigured, which each stage handles itself.
const named = (field: string): string[] =>
  (SCHEMA.properties.runners.properties[field]?.enum ?? []).filter(
    (name): name is string => name !== null && name !== 'manual',
  )

describe('the triage runners the schema accepts', () => {
  it.each(named('triage'))('triage accepts %s', (name) => {
    expect(() => selectTriageRunner(name)).not.toThrow()
  })

  it.each(named('triageRefiner'))('triageRefiner accepts %s', (name) => {
    expect(() => selectTriageRefiner(name)).not.toThrow()
  })
})
