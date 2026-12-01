const { app, nativeImage } = require('electron')
const { mkdirSync, writeFileSync } = require('node:fs')
const { dirname, join } = require('node:path')

const root = join(__dirname, '..')
const source = join(root, 'branding/mkhedari-icon.png')

app.whenReady().then(() => {
  const image = nativeImage.createFromPath(source)
  if (image.isEmpty()) throw new Error(`Could not load ${source}`)

  for (const [file, size] of [[join(root, 'build/icon.png'), 512], [join(root, 'public/icon.png'), 64]]) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, image.resize({ width: size, height: size, quality: 'best' }).toPNG())
  }
  app.quit()
}).catch(error => {
  console.error(error.message)
  app.exit(1)
})
