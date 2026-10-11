import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')
const browser = await chromium.launch({ headless: true, channel: process.env.RADAR_BROWSER_CHANNEL ?? 'chrome' })
const url = process.env.RADAR_PREVIEW_URL ?? 'http://127.0.0.1:4178/'
const data = { schemaVersion: 2, gardens: [{ id: 'g1', name: '阳台・菜園 🌱', environment: 'balcony', exposure: 'fullSun', createdAt: '2026-10-11T00:00:00Z', updatedAt: '2026-10-11T00:00:00Z' }], plantings: [], activities: [], preferences: { primaryGardenId: 'g1', temperatureUnit: 'celsius', locale: 'zh-CN' } }
const key = 'garden-radar:data:v2'
const errors = []
const desktop = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true })
const mobile = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })
try {
  await desktop.addInitScript(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), { key, data })
  // Exercise the actual browser fallback implementation on the receiving device.
  await mobile.addInitScript(() => { window.CompressionStream = undefined; window.DecompressionStream = undefined })
  const source = await desktop.newPage(); const target = await mobile.newPage(); source.setDefaultTimeout(10000); target.setDefaultTimeout(10000)
  for (const page of [source, target]) { page.on('pageerror', error => errors.push(error.message)); await page.goto(url); await page.getByRole('navigation').getByRole('button', { name: '设置' }).click() }
  const downloadPromise = source.waitForEvent('download')
  await source.getByRole('button', { name: '导出备份', exact: true }).click()
  const download = await downloadPromise
  assert.match(download.suggestedFilename(), /\.json\.gz$/)
  const bytes = await readFile(await download.path())
  const envelope = JSON.parse(gunzipSync(bytes).toString('utf8'))
  assert.equal(envelope.app, 'garden-radar'); assert.deepEqual(envelope.data, data)
  const code = await source.getByRole('textbox', { name: '最近导出的 B1G 迁移码' }).inputValue()
  assert.match(code, /^B1G\.[A-Za-z0-9_-]+$/)
  const input = target.getByRole('textbox', { name: '恢复备份' })
  await input.fill(code)
  await target.getByRole('button', { name: '检查并恢复' }).click()
  await target.getByRole('dialog').waitFor()
  assert.equal(await target.evaluate(key => localStorage.getItem(key), key), null)
  await target.getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await target.evaluate(key => localStorage.getItem(key), key), null)
  await target.locator('input[type=file]').setInputFiles({ name: 'misleading.txt', mimeType: 'text/plain', buffer: bytes })
  await target.getByRole('dialog').waitFor()
  await target.getByRole('button', { name: '恢复备份' }).click()
  await target.getByText('备份已恢复，任务与推荐已重新推导。', { exact: true }).waitFor()
  assert.deepEqual(JSON.parse(await target.evaluate(key => localStorage.getItem(key), key)), data)
  // Fallback export must be importable by the native desktop implementation.
  const fallbackDownload = target.waitForEvent('download')
  await target.getByRole('button', { name: '导出备份', exact: true }).click(); await fallbackDownload
  const fallbackCode = await target.getByRole('textbox', { name: '最近导出的 B1G 迁移码' }).inputValue()
  await source.getByRole('textbox', { name: '恢复备份' }).fill(fallbackCode)
  await source.getByRole('button', { name: '检查并恢复' }).click(); await source.getByRole('dialog').waitFor()
  await source.getByRole('button', { name: '取消', exact: true }).click()
  const before = await target.evaluate(key => localStorage.getItem(key), key)
  await input.fill('B1I.abc'); await target.getByRole('button', { name: '检查并恢复' }).click()
  await target.getByText('这是其他应用的备份，无法恢复到 Garden Radar。', { exact: true }).waitFor()
  assert.equal(await target.evaluate(key => localStorage.getItem(key), key), before)
  await input.fill(code); await target.getByRole('button', { name: '检查并恢复' }).click(); await target.getByRole('dialog').waitFor()
  await target.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('quota', 'QuotaExceededError') } })
  await target.getByRole('button', { name: '恢复备份' }).click()
  await target.getByText('浏览器无法写入恢复数据，当前数据未被替换。', { exact: true }).waitFor()
  assert.equal(await target.evaluate(key => localStorage.getItem(key), key), before)
  assert.equal(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  assert.deepEqual(errors, [])
  console.log('Backup browser checks passed: native/fallback desktop-mobile transfer, binary download, content detection, confirmation/cancel, invalid-app safety, failed-write safety.')
} finally { await desktop.close(); await mobile.close(); await browser.close() }
