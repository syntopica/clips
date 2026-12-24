import { afterEach, expect, it, vi } from 'vitest'
import { readCaptureToken } from './read-capture-token.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

it('names the setting that is missing and no page of one instance', () => {
  vi.stubEnv('CAPTURE_TOKEN', '')

  expect(() => readCaptureToken()).toThrow(/^CAPTURE_TOKEN is not set/u)
  expect(() => readCaptureToken()).not.toThrow(/\.md|brain/u)
})
