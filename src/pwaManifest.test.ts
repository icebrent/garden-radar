import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const publicRoot = new URL('../public/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', publicRoot), 'utf8'))

describe('PWA manifest', () => {
  it('defines the Garden Radar standalone identity', () => {
    expect(manifest).toMatchObject({ name: 'Garden Radar', short_name: 'Garden Radar', start_url: '/', scope: '/', display: 'standalone', theme_color: '#2f6d48', background_color: '#f4f6f2' })
  })
  it('references existing common and maskable icons', () => {
    expect(manifest.icons.some((icon: { sizes: string }) => icon.sizes === '192x192')).toBe(true)
    expect(manifest.icons.some((icon: { sizes: string }) => icon.sizes === '512x512')).toBe(true)
    expect(manifest.icons.some((icon: { purpose?: string }) => icon.purpose === 'maskable')).toBe(true)
    for (const icon of manifest.icons) expect(existsSync(new URL(icon.src.replace(/^\//, ''), publicRoot))).toBe(true)
  })
})
