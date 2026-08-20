import type { AppData } from '../models/types'
import { isAppData, migrateData, parseImport } from './storage'

export const BACKUP_PREFIX = 'GR1'

export type BackupError = 'prefix' | 'version' | 'checksum' | 'payload' | 'schema'
export type BackupResult = { ok: true; data: AppData; format: 'gr1' | 'json' } | { ok: false; reason: BackupError }

const utf8 = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

function crc32(value: string) {
  let crc = 0xffffffff
  for (const byte of utf8.encode(value)) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')
}

function toBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string) {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) throw new Error('Invalid Base64URL')
  const standard = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(standard.padEnd(Math.ceil(standard.length / 4) * 4, '='))
  return Uint8Array.from(binary, character => character.charCodeAt(0))
}

export function encodeBackup(data: AppData) {
  if (!isAppData(data)) throw new Error('Cannot back up invalid Garden Radar data')
  const payload = toBase64Url(utf8.encode(JSON.stringify(data)))
  return `${BACKUP_PREFIX}.${payload}.${crc32(payload)}`
}

export function decodeBackup(text: string): BackupResult {
  const normalized = text.trim()
  const parts = normalized.split('.')
  if (parts.length !== 3) return { ok: false, reason: /^GR\d+\./.test(normalized) ? 'payload' : 'prefix' }
  const [prefix, payload, checksum] = parts
  if (prefix !== BACKUP_PREFIX) return { ok: false, reason: /^GR\d+$/.test(prefix) ? 'version' : 'prefix' }
  if (!payload || !/^[A-Za-z0-9_-]+$/.test(payload) || payload.length % 4 === 1) return { ok: false, reason: 'payload' }
  if (!/^[0-9a-fA-F]{8}$/.test(checksum) || crc32(payload) !== checksum.toLowerCase()) return { ok: false, reason: 'checksum' }
  let value: unknown
  try { value = JSON.parse(decoder.decode(fromBase64Url(payload))) } catch { return { ok: false, reason: 'payload' } }
  const data = migrateData(value)
  return data ? { ok: true, data, format: 'gr1' } : { ok: false, reason: 'schema' }
}

export function parseUserBackup(text: string): BackupResult {
  if (text.trimStart().startsWith('{')) {
    const result = parseImport(text)
    return result.ok ? { ...result, format: 'json' } : { ok: false, reason: result.reason === 'json' ? 'payload' : 'schema' }
  }
  return decodeBackup(text)
}
