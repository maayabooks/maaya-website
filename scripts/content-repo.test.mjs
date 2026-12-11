import { afterEach, describe, expect, it, vi } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { configuration, readBundle, writeBundle, bundleHash, root, git, publishContent, pullContent, prepareContent, saveContentDocument } from './content-repo.mjs'

const temporary = []
afterEach(async () => { for (const directory of temporary.splice(0)) await fs.rm(directory, { recursive: true, force: true }) })
async function fixture() {
  const directory = await fs.mkdtemp(path.join(tmpdir(), 'store-split-test-'))
  temporary.push(directory)
  const files = await readBundle(root, true)
  const website = path.join(directory, 'website')
  await fs.mkdir(website)
  const remote = path.join(directory, 'remote.git')
  await git(directory, ['init', '--bare', remote])
  const config = { ...configuration({}, website), repo: remote }
  await git(directory, ['clone', '--', remote, config.checkout])
  await git(config.checkout, ['config', 'user.name', 'Store Test'])
  await git(config.checkout, ['config', 'user.email', 'test@example.com'])
  await writeBundle(config.checkout, files)
  await prepareContent(config)
  return { directory, website, files, config }
}
describe('sibling content repository', () => {
  it('keeps content outside the website and rejects unsafe repo configuration', () => {
    expect(configuration({}, '/workspace/website').checkout).toBe(path.resolve('/workspace/content'))
    expect(configuration({ CONTENT_REPO_DIR: '../data' }, '/workspace/website').checkout).toBe(path.resolve('/workspace/data'))
    for (const website of ['/workspace/website', '/workspace/website/']) expect(() => configuration({ CONTENT_REPO_DIR: './data' }, website)).toThrow('outside')
    for (const url of ['https://token@github.com/example/books', 'https://evil.example/repo', '--upload-pack=evil']) expect(() => configuration({ CONTENT_REPO_URL: url })).toThrow()
    expect(() => configuration({ CONTENT_REPO_BRANCH: '../main' })).toThrow()
  })
  it('generates only a validated build snapshot and rejects symlinked sources', async () => {
    const { website, config, files } = await fixture()
    await fs.writeFile(path.join(config.checkout, '.env'), 'SECRET=must-not-export')
    expect(bundleHash(await readBundle(website, true))).toBe(bundleHash(files))
    expect([...files.keys()].every(file => /^(content|assets|book-covers|journal-images|hero-images|studio-book-covers)\//.test(file))).toBe(true)
    expect(files.has('assets/logo-light.svg')).toBe(true)
    const catalog = JSON.parse(files.get('content/catalog.json'))
    expect(files.has(catalog.bookCoverImages[catalog.books[0].id])).toBe(true)
    await expect(fs.stat(path.join(website, 'src/content/home.json'))).rejects.toThrow()
    const target = path.join(config.checkout, process.platform === 'win32' ? 'assets' : 'content/home.json')
    await fs.rename(target, target + '.original')
    await fs.symlink(target + '.original', target, process.platform === 'win32' ? 'junction' : 'file')
    await expect(prepareContent(config)).rejects.toThrow('Symlinks')
  })
  it('builds and publishes edits directly from the sibling repo while protecting remote changes', async () => {
    const { config, directory, website } = await fixture()
    const first = await publishContent(config)
    expect((await publishContent(config)).revision).toBe(first.revision)
    expect(await publishContent(config, { skipUnchanged: true })).toEqual({
      revision: first.revision, message: 'Content is already up to date.',
    })
    const file = path.join(config.checkout, 'content/home.json')
    const home = JSON.parse(await fs.readFile(file, 'utf8'))
    home.hero.titleLine = 'Edited in the real content repository'
    await fs.writeFile(file, JSON.stringify(home))
    await prepareContent(config)
    expect(JSON.parse(await fs.readFile(path.join(website, '.cache/content/home.json'), 'utf8')).hero.titleLine).toBe(home.hero.titleLine)
    await expect(pullContent(config)).rejects.toThrow('local edits')
    const second = await publishContent(config, { skipUnchanged: true })
    expect(second.revision).not.toBe(first.revision)
    const other = path.join(directory, 'other')
    await git(directory, ['clone', '--branch', 'main', config.repo, other])
    await git(other, ['config', 'user.name', 'Other Test'])
    await git(other, ['config', 'user.email', 'other@example.com'])
    home.hero.titleLine = 'Remote edit'
    await fs.writeFile(path.join(other, 'content/home.json'), JSON.stringify(home))
    await git(other, ['add', 'content/home.json'])
    await git(other, ['commit', '-m', 'Remote change'])
    await git(other, ['push', 'origin', 'main'])
    await expect(publishContent(config)).rejects.toThrow('GitHub has a different version')
    await pullContent(config)
    expect(JSON.parse(await fs.readFile(file, 'utf8')).hero.titleLine).toBe('Remote edit')
    expect(JSON.parse(await fs.readFile(path.join(website, '.cache/content/home.json'), 'utf8')).hero.titleLine).toBe('Remote edit')
  }, 20000)
  it('can bootstrap a fresh website clone from the content remote', async () => {
    const { config, directory } = await fixture()
    await publishContent(config)
    const freshWebsite = path.join(directory, 'fresh-website')
    await fs.mkdir(freshWebsite)
    const freshConfig = { ...configuration({ CONTENT_REPO_DIR: '../fresh-content' }, freshWebsite), repo: config.repo }
    await prepareContent(freshConfig)
    expect(await git(freshConfig.checkout, ['remote', 'get-url', 'origin'])).toBe(config.repo)
    const freshBundle = await readBundle(freshWebsite, true)
    expect(bundleHash(freshBundle)).toBe(bundleHash(await readBundle(freshConfig.checkout)))
    expect(freshBundle.has('assets/logo-dark-extended.svg')).toBe(true)
  })
  it('checks the configured origin independently of Git URL rewrites', async () => {
    const { config } = await fixture()
    const origin = 'https://github.com/maayabooks/maaya-content.git'
    await git(config.checkout, ['remote', 'set-url', 'origin', origin])
    const mirror = 'https://github.com/example/maaya-content-mirror.git'
    await git(config.checkout, ['config', `url.${mirror}.insteadOf`, origin])
    expect(await git(config.checkout, ['remote', 'get-url', 'origin'])).toBe(mirror)
    await expect(prepareContent({ ...config, repo: origin })).resolves.toMatchObject({ directory: config.checkout })
    await expect(prepareContent({ ...config, repo: mirror })).rejects.toThrow('remote differs')
  })
  it('can configure CI clone authentication without adding credentials to the origin', async () => {
    const { config, directory } = await fixture()
    await publishContent(config)
    const website = path.join(directory, 'private-build')
    await fs.mkdir(website)
    const url = 'https://github.com/maayabooks/maaya-content.git'
    const build = configuration({ CONTENT_REPO_URL: url, CONTENT_REPO_DIR: '../private-content' }, website)
    vi.stubEnv('CONTENT_REPO_READ_TOKEN', 'test-only-content-token')
    vi.stubEnv('CONTENT_FETCH_ON_BUILD', '1')
    vi.stubEnv('GIT_CONFIG_COUNT', '1')
    vi.stubEnv('GIT_CONFIG_KEY_0', `url.${config.repo}.insteadOf`)
    vi.stubEnv('GIT_CONFIG_VALUE_0', url)
    try {
      await prepareContent(build)
      const localConfig = await fs.readFile(path.join(build.checkout, '.git/config'), 'utf8')
      expect(localConfig).toContain(url)
      expect(localConfig).not.toMatch(/test-only-content-token|extraheader/i)
    } finally { vi.unstubAllEnvs() }
  }, 20000)
  it('commits Studio saves locally and publishes only the saved commit', async () => {
    const { config } = await fixture()
    const first = await publishContent(config)
    const source = await fs.readFile(path.join(config.checkout, 'content/home.json'))
    const home = JSON.parse(source)
    const revision = createHash('sha256').update(source).digest('hex')
    home.hero.titleLine = 'Saved in Studio'
    await fs.writeFile(path.join(config.checkout, 'notes.txt'), 'Outside Studio')
    await git(config.checkout, ['add', '--', 'notes.txt'])
    const saved = await saveContentDocument('home', home, revision, config)
    expect(saved.unpublished).toBe(1)
    expect(await git(config.checkout, ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD'])).toBe('content/home.json')
    expect(await git(config.checkout, ['diff', '--cached', '--name-only'])).toBe('notes.txt')
    expect((await git(config.checkout, ['ls-remote', 'origin', 'refs/heads/main'])).split(/\s+/)[0]).toBe(first.revision)
    const published = await publishContent(config, { commitChanges: false })
    expect((await git(config.checkout, ['ls-remote', 'origin', 'refs/heads/main'])).split(/\s+/)[0]).toBe(published.revision)
    expect(await git(config.checkout, ['diff', '--cached', '--name-only'])).toBe('notes.txt')
  }, 20000)
  it('does not publish unrelated staged files', async () => {
    const { config } = await fixture()
    await fs.writeFile(path.join(config.checkout, 'notes.txt'), 'private local notes')
    await git(config.checkout, ['add', 'notes.txt'])
    await expect(publishContent(config)).rejects.toThrow('Unrelated files are staged')
  })
})
