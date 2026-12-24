import { configuredPath } from './configured-path.ts'

// For the shell jobs under tools/, which used to read the tracked file alone
// and so missed defaults and the instance's local settings.
try {
  const [root, field] = process.argv.slice(2)
  if (!root || !field)
    throw new Error('usage: print-configured-path-cli.ts <data> <field>')
  process.stdout.write(`${configuredPath(root, field)}\n`)
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  )
  process.exitCode = 78
}
