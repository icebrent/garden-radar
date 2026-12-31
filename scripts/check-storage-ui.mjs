import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ headless: true, channel: process.env.RADAR_BROWSER_CHANNEL ?? 'chrome' })
const url = process.env.RADAR_PREVIEW_URL ?? 'http://127.0.0.1:4178/'
const key = 'garden-radar:data:v2'
const data = {
  schemaVersion: 2,
  gardens: [{ id: 'g1', name: '旧菜园', environment: 'balcony', exposure: 'fullSun', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }],
  plantings: [], activities: [], preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' },
}
const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 320, height: 780 } })
context.setDefaultTimeout(8000)
await context.route('https://api.open-meteo.com/**', route => route.abort())
const errors = []
context.on('page', page => page.on('pageerror', error => errors.push(error.message)))
const button = (page, name) => page.getByRole('button', { name, exact: true })
const nameInput = page => page.getByPlaceholder('例如：阳台菜园')
const read = page => page.evaluate(key => localStorage.getItem(key), key)
async function settings(page) {
  await button(page, '设置').click()
  await nameInput(page).waitFor()
}
async function preview(page, value) {
  const payload = { format: 'AULOS_BACKUP', version: 1, app: 'garden-radar', schemaVersion: 2, exportedAt: new Date().toISOString(), data: value }
  await page.getByRole('textbox', { name: '恢复备份' }).fill('B1G.' + gzipSync(JSON.stringify(payload)).toString('base64url'))
  await button(page, '检查并恢复').click()
  await page.getByRole('dialog').waitFor()
}
async function restore(page, value) {
  await preview(page, value)
  await button(page, '恢复备份').click()
  await page.waitForFunction(({ key, value }) => localStorage.getItem(key) === JSON.stringify(value), { key, value })
  await page.getByText('备份已恢复，任务与推荐已重新推导。', { exact: true }).waitFor()
  assert.deepEqual(JSON.parse(await read(page)), value)
}

try {
  const a = await context.newPage()
  await a.goto(url)
  await settings(a)
  await restore(a, data)
  const b = await context.newPage()
  await b.goto(url)
  await settings(b)
  await preview(b, data)
  const next = structuredClone(data)
  Object.assign(next.gardens[0], { name: '新菜园', environment: 'indoor', exposure: 'lowSun', defaultGrowingMethod: 'inGround', locationLabel: '测试地点', latitude: 10, longitude: 20 })
  await restore(a, next)
  assert.equal(await nameInput(a).inputValue(), '新菜园')
  assert.deepEqual(await a.locator('form select').evaluateAll(items => items.map(i => i.value)), ['indoor', 'lowSun', 'inGround'])
  await a.getByText('测试地点', { exact: true }).waitFor()
  await button(b, '恢复备份').click()
  await button(b, '重新载入').waitFor()
  assert.equal(await button(b, '保存我的菜园').isDisabled(), true)
  assert.equal(await button(b, '清空所有数据').isDisabled(), true)
  assert.deepEqual(JSON.parse(await read(b)), next)
  next.preferences.primaryGardenId = next.gardens[0].id = 'g2'
  next.gardens[0].name = '另一个菜园'
  await restore(a, next)
  assert.equal(await nameInput(a).inputValue(), '另一个菜园')
  await button(a, '保存我的菜园').click()
  await a.getByText('已保存', { exact: true }).waitFor()
  assert.equal(JSON.parse(await read(a)).gardens[0].id, 'g2')

  await b.reload()
  await settings(b)
  await nameInput(a).fill('甲')
  await nameInput(b).fill('乙')
  // Hold the lock until both writes are queued, then release them together.
  await a.evaluate(async key => {
    await new Promise(resolve => {
      navigator.locks.request(key, () => new Promise(release => { window.releaseLock = release; resolve() }))
    })
  }, key)
  await Promise.all([a, b].map(p => button(p, '保存我的菜园').click()))
  await a.waitForFunction(async key => (await navigator.locks.query()).pending.filter(lock => lock.name === key).length === 2, key)
  await a.evaluate(() => window.releaseLock())
  await Promise.race([a, b].map(p => button(p, '重新载入').waitFor()))
  const winner = JSON.parse(await read(a)).gardens[0].name
  assert.ok(['甲', '乙'].includes(winner))
  const loser = winner === '甲' ? b : a
  await button(loser, '重新载入').waitFor()
  assert.equal(await button(loser, '保存我的菜园').isDisabled(), true)
  await b.close()

  const legacy = 'garden-radar:data:v1'
  await a.evaluate(key => localStorage.setItem(key, 'old'), legacy)
  const raw = '{损坏🌱'
  await a.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw })
  await a.reload()
  await button(a, '前往设置').click()
  assert.equal(await button(a, '导出备份').isDisabled(), true)
  await nameInput(a).fill('不可覆盖')
  assert.equal(await button(a, '保存我的菜园').isDisabled(), true)
  const downloaded = a.waitForEvent('download')
  await button(a, '下载原始存档').click()
  assert.equal(await readFile(await (await downloaded).path(), 'utf8'), raw)
  await button(a, '清空所有数据').click()
  await button(a, '取消').click()
  assert.equal(await read(a), raw)
  assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await restore(a, data)
  assert.equal(await button(a, '下载原始存档').count(), 0)
  assert.equal(await a.evaluate(key => localStorage.getItem(key), legacy), 'old')
  await button(a, '清空所有数据').click()
  await button(a.getByRole('dialog'), '清空所有数据').click()
  await a.waitForFunction(key => JSON.parse(localStorage.getItem(key)).gardens.length === 0, key)
  assert.equal(await nameInput(a).inputValue(), '')
  assert.equal(await a.evaluate(key => localStorage.getItem(key), legacy), null)
  await a.evaluate(() => {
    Storage.prototype.getItem = () => { throw new DOMException('denied', 'SecurityError') }
  })
  await nameInput(a).fill('不能保存')
  await button(a, '保存我的菜园').click()
  await button(a, '重新载入').waitFor()
  assert.equal(await button(a, '清空所有数据').isDisabled(), true)
  assert.equal(await button(a, '保存我的菜园').isDisabled(), true)
  assert.equal(await a.getByText('已保存', { exact: true }).count(), 0)
  await a.reload()
  assert.equal(JSON.parse(await read(a)).gardens.length, 0)
  assert.deepEqual(errors, [])
  console.log('Storage safety checks passed: restore drafts, stale confirmation, concurrent tabs, damaged data, recovery and reset.')
} finally { await browser.close() }
