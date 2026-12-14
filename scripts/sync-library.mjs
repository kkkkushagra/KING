import { createHash } from 'node:crypto'
import { access, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('../', import.meta.url))
const extensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'])
const output = path.join(root, 'public', 'archive')
const generated = path.join(root, 'generated')
export const library = await access(path.join(root, 'Library')).then(() => path.join(root, 'Library'))
  .catch(() => path.join(root, 'library'))

async function walk(directory, parts = []) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const relative = [...parts, entry.name]
    if (entry.isDirectory()) files.push(...await walk(path.join(directory, entry.name), relative))
    if (entry.isFile() && extensions.has(path.extname(entry.name).toLowerCase())) files.push(relative)
  }
  return files
}

async function json(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Library metadata: ' + file + ' — ' + error.message)
    return {}
  }
}

function humanize(name) {
  return name.replace(/[_-]+/g, ' ').replace(/\b[a-z]/, (letter) => letter.toUpperCase()).trim()
}

function inferCategory(name) {
  if (/poster|one.sheet/i.test(name)) return 'Posters'
  if (/stills?|screen.?shot|frame/i.test(name)) return 'Stills'
  if (/fan|edit|wallpaper/i.test(name)) return 'Fan edits'
  return 'All'
}

async function writeGenerated(filename, value) {
  const destination = path.join(generated, filename)
  const payload = JSON.stringify(value, null, 2) + '\n'
  const existing = await readFile(destination, 'utf8').catch(() => '')
  if (existing !== payload) await writeFile(destination, payload)
  return existing !== payload
}

export async function syncLibrary({ quiet = false } = {}) {
  const [notes, credits, files] = await Promise.all([
    json(path.join(root, 'content', 'library.json')),
    json(path.join(library, 'credits.json')),
    walk(library).catch((error) => {
      if (error.code !== 'ENOENT') throw error
      return []
    }),
    mkdir(output, { recursive: true }),
    mkdir(generated, { recursive: true }),
  ])
  const hasFolders = files.some((parts) => parts.length > 1)
  const manifest = []
  const order = new Map()
  let hero
  const sorted = files.sort((a, b) => a.join('/').localeCompare(b.join('/')))
  for (const [index, parts] of sorted.entries()) {
    const file = path.join(library, ...parts)
    const filename = parts.at(-1)
    const relative = parts.join('/')
    const extension = path.extname(filename).toLowerCase()
    const stem = path.basename(filename, path.extname(filename))
    const note = notes[relative] ?? {}
    const credit = credits[relative] ?? credits[filename] ?? {}
    const caption = credit.caption || note.caption || humanize(stem)
    const category = parts.length > 1
      ? humanize(parts[0]) || 'All'
      : hasFolders ? 'All' : note.category || inferCategory(stem)
    const slug = caption.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      || 'artwork-' + (index + 1)
    const downloadName = (slug.startsWith('king-') ? slug : 'king-' + slug) + extension
    try {
      const buffer = await readFile(file)
      const hash = createHash('sha256').update(relative).update('\0').update(buffer).digest('hex').slice(0, 16)
      const metadata = await sharp(buffer).metadata()
      const { width, height } = metadata.autoOrient
      const oriented = sharp(buffer).rotate()
      const assetDirectory = path.join(output, hash)
      await mkdir(assetDirectory, { recursive: true })
      const copy = path.join(assetDirectory, 'original' + extension)
      const preview = path.join(assetDirectory, 'preview.webp')
      const [blur] = await Promise.all([
        oriented.clone().resize({ width: 14, withoutEnlargement: true }).webp({ quality: 50 }).toBuffer(),
        access(copy).catch(() => copyFile(file, copy)),
        access(preview).catch(() => oriented.resize({ width: 1200, height: 1500, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 }).toFile(preview)),
      ])
      if (relative.toLowerCase() === 'main2.png') {
        const widths = [...new Set([480, 768, 1200].map((size) => Math.min(width, size)))]
        const variants = await Promise.all(widths.map(async (size) => {
          const name = 'hero-' + size + '.webp'
          const target = path.join(assetDirectory, name)
          await access(target).catch(() => oriented.clone().resize({ width: size }).webp({ quality: 78 }).toFile(target))
          return { width: size, src: '/archive/' + hash + '/' + name }
        }))
        hero = { src: variants.at(-1).src, srcSet: variants.map(({ src, width: size }) => src + ' ' + size + 'w').join(', ') }
      }
      manifest.push({
        id: hash, caption, category, width, height, downloadName,
        credit: credit.credit || note.credit || '',
        src: '/archive/' + hash + '/preview.webp',
        original: '/archive/' + hash + '/original' + extension,
        blur: 'data:image/webp;base64,' + blur.toString('base64'),
      })
      if (typeof note.order === 'number') order.set(hash, note.order)
    } catch (error) {
      console.warn('Skipped library image ' + relative + ' — ' + error.message)
    }
  }
  manifest.sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity)
    || a.caption.localeCompare(b.caption))
  if (!hero) throw new Error('Could not prepare the hero image from Library/main2.png')
  const [changed] = await Promise.all([writeGenerated('library.json', manifest), writeGenerated('hero.json', hero)])
  if (!quiet || changed) console.log('Indexed ' + manifest.length + ' KING library images')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await syncLibrary()
