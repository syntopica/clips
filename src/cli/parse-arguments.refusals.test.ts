import { describe, expect, it } from 'vitest'
import { COMMAND_FLAGS } from './command-flags.ts'
import { parseArguments } from './parse-arguments.ts'

describe('parseArguments refuses a flag the command would ignore', () => {
  it.each(Object.keys(COMMAND_FLAGS).filter((name) => name !== 'help'))(
    'refuses every flag %s does not act on',
    (command) => {
      const supported = COMMAND_FLAGS[command as keyof typeof COMMAND_FLAGS]
      const every = Object.values(COMMAND_FLAGS).flat()
      for (const flag of every.filter((name) => !supported.includes(name)))
        expect(() => parseArguments([command, flag, '01KYFXAB'])).toThrow(
          `${flag} is not an option of this command`,
        )
    },
  )

  it.each(['', '01', '01KYFXA', '01KYFXA*'])(
    'refuses --clip %j, which does not name a clip',
    (value) => {
      for (const command of ['ingest', 'requeue'])
        expect(() => parseArguments([command, '--clip', value])).toThrow(
          /--clip needs a clip id or at least its first 8 characters/,
        )
    },
  )

  it.each([
    [['status', '--items'], /--items needs --json/],
    [['harvest', '--capture-all'], /--capture-all needs --promote/],
    [['harvest', '--promote', '--dry-run'], /--promote has no --dry-run/],
    [
      ['harvest', '--promote', '--source', 'newsletter'],
      /--promote does not take --source/,
    ],
    [
      ['harvest', '--promote', '--since', '2026-07-01'],
      /--promote does not take --since/,
    ],
  ])('refuses %j, where one flag would be ignored', (argv, message) => {
    expect(() => parseArguments(argv)).toThrow(message)
  })
})
