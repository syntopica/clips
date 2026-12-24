import { describe, expect, it } from 'vitest'
import { captureStderr } from '../testing/capture-stderr.ts'
import { EXIT_CODE } from './exit-code.ts'
import { runCli } from './run-cli.ts'

describe('runCli', () => {
  it('resolves to EXIT_CODE.fatalLocal for a parse error instead of throwing', async () => {
    await expect(runCli(['refresh'])).resolves.toBe(EXIT_CODE.fatalLocal)
  })

  it('says which flag a command does not take, before reading any instance', async () => {
    let code = 0
    const { stderr } = await captureStderr(async () => {
      code = await runCli(['--data', '/nowhere', 'pull', '--dry-run'])
      return code
    })
    expect(code).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toBe(
      '--dry-run is not an option of this command, which takes none\n',
    )
  })

  it.each(['abc', '0'])('names --limit and its value %s', async (value) => {
    let code = 0
    const { stderr } = await captureStderr(async () => {
      code = await runCli(['--data', '/nowhere', 'drain', '--limit', value])
      return code
    })
    expect(code).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toBe(`--limit must be a positive integer: ${value}\n`)
  })

  it("prints an unexpected failure's own message", async () => {
    const { stderr } = await captureStderr(async () => runCli(['doctor', 'x']))
    expect(stderr).toBe('doctor does not accept additional arguments\n')
  })
})
