import fs from 'node:fs/promises'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash, randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { validateContent } from './validate-content.mjs'
import shelfPicks from '../src/home-shelf-picks.json' with { type: 'json' }

import { root, names, contentRepository } from './content-paths.mjs'
export { root, names }
const execute = promisify(execFile)
const digest = data => createHash('sha256').update(data).digest('hex')
const studioImageLimit = 2 * 1024 * 1024
const storefrontAssetPaths = [
  'chennai-area-preview.webp', 'maaya-daylight.webp', 'maaya-exam-prep.webp', 'maaya-journal-desk.webp',
  'maaya-shop-counter.webp', 'maaya-warm-travel.webp', 'maaya-windy-night.webp', 'study-desk.webp',
  'logo-dark-extended.svg', 'logo-dark.svg', 'logo-light-extended.svg', 'logo-light.svg',
  ...new Set(Object.values(shelfPicks).flat().map(book => 'home-covers/' + book.coverFile)),
].map(file => 'assets/' + file)
function studioImageExtension(bytes) {
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg'
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png'
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return 'webp'
}
export function configuration(env = process.env, directory = root) {
  directory = path.resolve(directory)
  const repo = env.CONTENT_REPO_URL || ''
  if (repo && !/^(https:\/\/github\.com\/|git@github(?:\.com|-personal):)[\w.-]+\/[\w.-]+(?:\.git)?$/.test(repo)) throw new Error('CONTENT_REPO_URL must be a credential-free GitHub HTTPS or SSH URL (github-personal is supported locally).')
  const branch = env.CONTENT_REPO_BRANCH || 'main'
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(branch)) throw new Error('Use a simple content branch name such as main.')
  const checkout = contentRepository(env, directory)
  if (checkout === directory || checkout.startsWith(directory + path.sep)) throw new Error('CONTENT_REPO_DIR must be outside the website repository.')
  return { repo, branch, directory, checkout }
}
export async function git(cwd, args, environment = {}) {
  try {
    return (await execute('git', args, { cwd, env: { ...process.env, ...environment, GIT_TERMINAL_PROMPT: '0' }, timeout: 120000, maxBuffer: 8 * 1024 * 1024 })).stdout.trim()
  } catch {
    const command = args[0].startsWith('--config-env=') ? args[1] : args[0]
    throw new Error('Git ' + command + ' failed. Check authentication, network, branch and repository permissions. Local edits are retained.')
  }
}

function buildGit(config, cwd, args) {
  const token = process.env.CONTENT_REPO_READ_TOKEN?.trim()
  if (!token) return git(cwd, args)
  if (!config.repo.startsWith('https://github.com/')) {
    throw new Error('CONTENT_REPO_READ_TOKEN requires the credential-free GitHub HTTPS URL.')
  }
  const credentials = Buffer.from('x-access-token:' + token).toString('base64')
  const header = '--config-env=http.' + config.repo + '.extraHeader=MAAYA_CONTENT_AUTH_HEADER'
  return git(cwd, [header, ...args], { MAAYA_CONTENT_AUTH_HEADER: 'Authorization: Basic ' + credentials })
}
async function exists(file) { try { await fs.lstat(file); return true } catch (error) { if (error.code === 'ENOENT') return false; throw error } }
async function regularRead(base, relative) {
  let current = base
  for (const part of relative.split('/')) {
    current = path.join(current, part)
    if ((await fs.lstat(current)).isSymbolicLink()) throw new Error('Symlinks are not allowed in content: ' + relative)
  }
  if (!(await fs.stat(current)).isFile()) throw new Error('Expected a content file: ' + relative)
  return fs.readFile(current)
}
// Copy storefront assets and the images referenced by content, alongside the JSON files.
function journalImagePaths(journal) {
  return new Set(journal.articles.flatMap(({ image, author }) => [image?.path, author?.image]).filter(Boolean))
}
function studioImagePaths(content) {
  const paths = journalImagePaths(content.journal)
  for (const { image } of Object.values(content.home.scenes?.copy ?? {})) if (image) paths.add(image.path)
  for (const image of Object.values(content.catalog.bookCoverImages ?? {})) paths.add(image)
  return paths
}
export async function readBundle(directory, website = false) {
  const contentDir = website ? '.cache/content' : 'content'
  const coverDir = website ? 'public/book-covers' : 'book-covers'
  const files = new Map(), content = {}
  for (const name of names) {
    const bytes = await regularRead(directory, contentDir + '/' + name + '.json')
    content[name] = JSON.parse(bytes)
    files.set('content/' + name + '.json', bytes)
  }
  const errors = validateContent(content)
  if (errors.length) throw new Error(errors.slice(0, 6).join('\n'))
  for (const asset of storefrontAssetPaths) {
    const bytes = await regularRead(directory, (website ? 'public/' : '') + asset)
    files.set(asset, bytes)
  }
  const bytes = await regularRead(directory, coverDir + '/manifest.json')
  const manifest = JSON.parse(bytes)
  if (manifest.version !== 1 || !manifest.books || typeof manifest.books !== 'object') throw new Error('Invalid cover manifest.')
  files.set('book-covers/manifest.json', bytes)
  for (const record of Object.values(manifest.books)) {
    if (record.status !== 'ready') continue
    if (typeof record.path !== 'string' || !/^book-covers\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(record.path)) throw new Error('The trial content repository requires local cached cover paths.')
    const image = await regularRead(directory, (website ? 'public/' : '') + record.path)
    if (image.length > 5 * 1024 * 1024) throw new Error('Cover exceeds 5 MB: ' + record.path)
    files.set(record.path, image)
  }
  for (const imagePath of studioImagePaths(content)) {
    const bytes = await regularRead(directory, (website ? 'public/' : '') + imagePath)
    if (bytes.length > studioImageLimit || path.posix.basename(imagePath) !== digest(bytes) + '.' + studioImageExtension(bytes)) {
      throw new Error('Invalid Studio image: ' + imagePath)
    }
    files.set(imagePath, bytes)
  }
  return files
}
export function bundleHash(files) {
  return digest([...files].sort(([a], [b]) => a.localeCompare(b)).map(([name, bytes]) => name + ':' + digest(bytes)).join('\n'))
}
export async function writeBundle(directory, files, website = false) {
  for (const [relative, bytes] of files) {
    const destination = website ? relative.startsWith('content/') ? '.cache/' + relative : 'public/' + relative : relative
    const parent = path.dirname(destination)
    let current = directory
    for (const part of parent.split('/')) {
      current = path.join(current, part)
      if (await exists(current)) {
        if ((await fs.lstat(current)).isSymbolicLink()) throw new Error('Refusing to write through a symlink.')
      } else await fs.mkdir(current)
    }
    const file = path.join(directory, destination)
    if (await exists(file) && (await fs.lstat(file)).isSymbolicLink()) throw new Error('Refusing to replace a symlink.')
    const temporary = file + '.' + randomUUID() + '.tmp'
    await fs.writeFile(temporary, bytes)
    await fs.rename(temporary, file)
  }
}
async function locked(config, task) {
  await fs.mkdir(path.join(config.directory, '.cache'), { recursive: true })
  const lock = path.join(config.directory, '.cache/content-repo.lock')
  let handle
  try { handle = await fs.open(lock, 'wx') } catch { throw new Error('Another content operation is running. Try again after it finishes.') }
  try { return await task() } finally { await handle.close(); await fs.unlink(lock) }
}

export async function saveContentDocument(name, document, revision, config = configuration(), upload) {
  if (!['catalog', 'home', 'journal'].includes(name)) throw new Error('Choose a Studio document.')
  return locked(config, async () => {
    await checkout(config)
    const relative = 'content/' + name + '.json'
    const files = await readBundle(config.checkout)
    if (digest(files.get(relative)) !== revision) return null
    const content = Object.fromEntries(names.map(key => [key, JSON.parse(files.get('content/' + key + '.json'))]))
    const updated = new Map()
    const uploads = Array.isArray(upload) ? upload : upload ? [upload] : []
    if (uploads.length > (name === 'journal' ? 2 : 1)) throw new Error('Too many images in one save.')
    for (const item of uploads) {
      const heroUpload = name === 'home' && item?.target === 'hero'
      const coverUpload = name === 'catalog' && item?.target === 'book-cover' && typeof item.bookId === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.bookId)
      const journalUpload = name === 'journal' && (!item?.target || ['article', 'author'].includes(item.target))
      if ((!heroUpload && !journalUpload && !coverUpload) || typeof item?.base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(item.base64)) {
        throw new Error('Choose a JPEG, PNG or WebP image.')
      }
      const image = Buffer.from(item.base64, 'base64')
      const extension = studioImageExtension(image)
      if (!extension || image.length > studioImageLimit) throw new Error('Images must be JPEG, PNG or WebP and no larger than 2 MB.')
      const imagePath = (coverUpload ? 'studio-book-covers/' : heroUpload ? 'hero-images/' : 'journal-images/') + digest(image) + '.' + extension
      if (coverUpload) {
        document.bookCoverImages = { ...document.bookCoverImages, [item.bookId]: imagePath }
      } else if (heroUpload) {
        const scene = Object.hasOwn(document.scenes?.copy ?? {}, item.slug) && document.scenes.copy[item.slug]
        if (!scene || !document.scenes.featured?.includes(item.slug)) throw new Error('Choose a Hero slide for the uploaded image.')
        scene.image = { path: imagePath, alt: item.alt }
      } else {
        const article = document.articles?.find(entry => entry.slug === item.slug)
        if (!article) throw new Error('Choose an article for the uploaded image.')
        if (item.target === 'author') article.author = { ...article.author, image: imagePath }
        else article.image = { path: imagePath, alt: item.alt }
      }
      updated.set(imagePath, image)
    }
    content[name] = document
    const errors = validateContent(content)
    if (errors.length) throw new Error(errors.slice(0, 6).join('\n'))
    for (const imagePath of studioImagePaths(content)) {
      if (!files.has(imagePath) && !updated.has(imagePath)) throw new Error('Upload the image before attaching it to Studio content.')
    }
    const bytes = Buffer.from(JSON.stringify(document, null, 2) + '\n')
    updated.set(relative, bytes)
    for (const [file, data] of updated) if (files.get(file)?.equals(data)) updated.delete(file)
    const paths = [...updated.keys()]
    const pending = await unpublishedContentCount(config)
    if (!paths.length) return { revision, unpublished: pending, snapshotUpdated: true }
    if (await git(config.checkout, ['diff', '--cached', '--name-only', '--', ...paths])) {
      throw new Error('Some of these files already have changes staged outside Studio. Ask the site maintainer to finish them first.')
    }
    const originals = new Map()
    for (const file of paths) {
      if (await exists(path.join(config.checkout, file))) originals.set(file, await regularRead(config.checkout, file))
    }
    let staged = false
    let committed = false
    try {
      await writeBundle(config.checkout, updated)
      staged = true
      await git(config.checkout, ['add', '--', ...paths])
      if (await git(config.checkout, ['diff', '--cached', '--name-only', '--', ...paths])) {
        const labels = { catalog: 'catalogue', home: 'homepage slides', journal: 'journal' }
        await git(config.checkout, ['commit', '--only', '-m', 'Update ' + labels[name], '--', ...paths])
        committed = true
      }
    } catch (error) {
      if (staged) await git(config.checkout, ['restore', '--staged', '--', ...paths])
      await writeBundle(config.checkout, originals)
      for (const file of paths) if (!originals.has(file)) await fs.rm(path.join(config.checkout, file), { force: true })
      throw error
    }
    let snapshotUpdated = false
    try {
      if (await exists(path.join(config.directory, '.cache/content', name + '.json'))) {
        await writeBundle(config.directory, updated, true)
        snapshotUpdated = true
      }
    } catch {
      // The source save already succeeded. The snapshot can be regenerated.
    }
    return { revision: digest(bytes), unpublished: pending + Number(committed), snapshotUpdated, ...(uploads.length ? { document } : {}) }
  })
}
async function checkout(config, forBuild = false) {
  if (!await exists(path.join(config.checkout, '.git'))) {
    if (await exists(config.checkout)) throw new Error('Content directory exists but is not a Git repository. Nothing was overwritten.')
    if (!config.repo) throw new Error('Clone the content repo beside the website or set CONTENT_REPO_URL.')
    const args = ['clone', '--', config.repo, config.checkout]
    if (forBuild) await buildGit(config, config.directory, args)
    else await git(config.directory, args)
  }
  // Compare the stored origin before Git applies transport aliases or CI mirror rules.
  if (config.repo && await git(config.checkout, ['config', '--local', '--get', 'remote.origin.url']) !== config.repo) throw new Error('Content repository remote differs from configuration.')
  if (await git(config.checkout, ['symbolic-ref', '--short', 'HEAD']) !== config.branch) throw new Error('Content repository is on the wrong branch.')
}
async function generate(config) {
  const files = await readBundle(config.checkout)
  await writeBundle(config.directory, files, true)
  return { directory: config.checkout, files: files.size }
}
export async function prepareContent(config = configuration()) {
  return locked(config, async () => {
    await checkout(config, true)
    if (process.env.CONTENT_FETCH_ON_BUILD === '1') {
      if (await git(config.checkout, ['status', '--porcelain'])) throw new Error('Content repository has local edits; refusing to pull over them.')
      await buildGit(config, config.checkout, ['fetch', 'origin'])
      await git(config.checkout, ['merge', '--ff-only', 'origin/' + config.branch])
    }
    return generate(config)
  })
}
export async function pullContent(config) {
  if (!config.repo) throw new Error('Content remote is not configured. Set CONTENT_REPO_URL when the new repository is ready.')
  return locked(config, async () => {
    await checkout(config)
    if (await git(config.checkout, ['status', '--porcelain'])) throw new Error('Content repository has local edits. Commit or publish them before pulling; nothing was overwritten.')
    await git(config.checkout, ['fetch', 'origin'])
    await git(config.checkout, ['merge', '--ff-only', 'origin/' + config.branch])
    await generate(config)
    return { revision: await git(config.checkout, ['rev-parse', 'HEAD']) }
  })
}
export async function unpublishedContentCount(config) {
  const remote = await git(config.checkout, ['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/' + config.branch])
  return Number(await git(config.checkout, ['rev-list', '--count', remote ? remote + '..HEAD' : 'HEAD']))
}

export async function publishContent(config, { skipUnchanged = false, commitChanges = true } = {}) {
  if (!config.repo) throw new Error('Content remote is not configured. Set CONTENT_REPO_URL when the new repository is ready.')
  return locked(config, async () => {
    await checkout(config)
    const files = await readBundle(config.checkout)
    const branchRef = 'refs/heads/' + config.branch
    const remoteRef = 'refs/remotes/origin/' + config.branch
    const head = await git(config.checkout, ['for-each-ref', '--format=%(objectname)', branchRef])
    if (skipUnchanged && head && head === await git(config.checkout, ['for-each-ref', '--format=%(objectname)', remoteRef])
      && !await git(config.checkout, ['status', '--porcelain', '--', ...files.keys()])) {
      return { revision: head, message: 'Content is already up to date.' }
    }
    await git(config.checkout, ['fetch', 'origin'])
    const remote = await git(config.checkout, ['for-each-ref', '--format=%(objectname)', remoteRef])
    if (remote && (!head || await git(config.checkout, ['merge-base', head, remote]).catch(() => '') !== remote)) throw new Error('GitHub has a different version. Your saved changes are still on this computer. Ask the site maintainer to sync the two versions before publishing.')
    if (!commitChanges) {
      if (!head || head === remote) return { revision: head, message: 'No saved changes to publish.' }
      if (await git(config.checkout, ['status', '--porcelain', '--', ...files.keys()])) {
        throw new Error('Some content files have changes that were made outside Studio. Ask the site maintainer to review them before publishing.')
      }
      await git(config.checkout, ['push', 'origin', 'HEAD:' + branchRef])
      return { revision: head, message: 'Published to GitHub. The website rebuild starts when the deploy hook is configured.' }
    }
    // Publish only the content bundle, never unrelated staged files or secrets.
    const allowed = new Set(files.keys())
    const stagedBefore = await git(config.checkout, ['diff', '--cached', '--name-only'])
    if (stagedBefore.split('\n').some(file => file && !allowed.has(file))) throw new Error('Unrelated files are staged in the content repository. Commit or unstage them before publishing.')
    await git(config.checkout, ['add', '--', ...files.keys()])
    if (await git(config.checkout, ['diff', '--cached', '--name-only'])) await git(config.checkout, ['commit', '-m', 'Update store content'])
    if (!head && !await git(config.checkout, ['for-each-ref', '--format=%(objectname)', 'refs/heads/' + config.branch])) throw new Error('There is no content to publish.')
    await git(config.checkout, ['push', 'origin', 'HEAD:' + branchRef])
    await generate(config)
    return { revision: await git(config.checkout, ['rev-parse', 'HEAD']), message: 'Content pushed. The website rebuild runs when the content dispatch workflow is configured.' }
  })
}
export async function exportContent(config) {
  const directory = path.join(config.directory, '.cache/content-export-' + randomUUID())
  await fs.mkdir(directory, { recursive: true })
  await writeBundle(directory, await readBundle(config.checkout))
  await fs.cp(path.join(root, 'templates/content-repo'), directory, { recursive: true })
  return { directory }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (await exists(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'))
  try {
    const config = configuration()
    const command = process.argv[2]
    if (command === 'export') console.log(await exportContent(config))
    else if (command === 'pull') console.log(await pullContent(config))
    else if (command === 'publish') console.log(await publishContent(config))
    else if (command === 'build' || command === 'prepare') {
      console.log(await prepareContent(config))
    } else throw new Error('Use prepare, export, pull, publish or build.')
  } catch (error) { console.error(error.message); process.exitCode = 1 }
}
