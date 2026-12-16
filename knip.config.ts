import { createKnipConfig } from '@syntopica/quality-config/knip'

const preset = createKnipConfig({
  framework: 'ts-package',
  // The mail CLI the owner installs on PATH.
  ignoreBinaries: ['vexa'],
})

export default Object.assign(preset, {
  // Started by path from tools/ (Python and shell), so no import reaches them.
  entry: [...[preset.entry ?? []].flat(), 'src/**/*-cli.ts!'],
})
