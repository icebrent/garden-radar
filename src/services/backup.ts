import { Gunzip, gzipSync } from 'fflate'
import type { AppData } from '../models/types'
import { isAppData } from './storage'

export const BACKUP_PREFIX = 'B1G'
export const MAX_BACKUP_CHARACTERS = 7_000_000
export const MAX_JSON_BYTES = 5 * 1024 * 1024
export const MAX_GZIP_BYTES = Math.floor((MAX_BACKUP_CHARACTERS - 4) * 3 / 4)
export type BackupError = 'prefix' | 'version' | 'app' | 'checksum' | 'payload' | 'schema' | 'size'
export type BackupResult = { ok: true; data: AppData } | { ok: false; reason: BackupError }
const utf8 = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
class BackupFailure extends Error {
  constructor(readonly reason: BackupError) { super(reason) }
}
function limit(size: number, maximum: number) { if (size > maximum) throw new BackupFailure('size') }
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}
export function toBackupCode(bytes: Uint8Array) {
  limit(bytes.length, MAX_GZIP_BYTES)
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  return `${BACKUP_PREFIX}.${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')}`
}
function fromBase64Url(value: string) {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) throw new BackupFailure('payload')
  const standard = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(standard.padEnd(Math.ceil(standard.length / 4) * 4, '='))
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
  if (toBackupCode(bytes).slice(4) !== value) throw new BackupFailure('payload')
  return bytes
}
async function readLimited(stream: ReadableStream<Uint8Array>, maximum: number) {
  const reader = stream.getReader(); const chunks: Uint8Array[] = []; let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length; limit(size, maximum); chunks.push(value)
    }
  } catch (error) { await reader.cancel().catch(() => undefined); throw error }
  finally { reader.releaseLock() }
  const output = new Uint8Array(size); let offset = 0
  for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
  return output
}
export async function compressGzip(bytes: Uint8Array) {
  limit(bytes.length, MAX_JSON_BYTES)
  const output = typeof CompressionStream === 'function'
    ? await readLimited(new Blob([bytes.slice().buffer]).stream().pipeThrough(new CompressionStream('gzip')), MAX_GZIP_BYTES)
    : gzipSync(bytes)
  limit(output.length, MAX_GZIP_BYTES)
  return output
}
export async function decompressGzip(bytes: Uint8Array) {
  limit(bytes.length, MAX_GZIP_BYTES)
  if (bytes.length < 18 || bytes[0] !== 31 || bytes[1] !== 139 || bytes[2] !== 8) throw new BackupFailure('payload')
  const trailer = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - 8, 8)
  limit(trailer.getUint32(4, true), MAX_JSON_BYTES)
  let output: Uint8Array
  if (typeof DecompressionStream === 'function') {
    output = await readLimited(new Blob([bytes.slice().buffer]).stream().pipeThrough(new DecompressionStream('gzip')), MAX_JSON_BYTES)
  } else {
    const chunks: Uint8Array[] = []; let size = 0
    const gunzip = new Gunzip(chunk => { size += chunk.length; limit(size, MAX_JSON_BYTES); chunks.push(chunk) })
    // Bound intermediate inflate allocations and check every output chunk.
    for (let offset = 0; offset < bytes.length; offset += 1024) gunzip.push(bytes.subarray(offset, offset + 1024), offset + 1024 >= bytes.length)
    output = new Uint8Array(size); let offset = 0
    for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length }
  }
  // fflate does not validate the Gzip trailer; check integrity on both paths.
  if (trailer.getUint32(4, true) !== output.length || trailer.getUint32(0, true) !== crc32(output)) throw new BackupFailure('checksum')
  return output
}
export async function encodeBackupFile(data: AppData) {
  if (!isAppData(data)) throw new BackupFailure('schema')
  const json = JSON.stringify({ format: 'AULOS_BACKUP', version: 1, app: 'garden-radar', schemaVersion: 2, exportedAt: new Date().toISOString(), data })
  limit(json.length, MAX_JSON_BYTES)
  return compressGzip(utf8.encode(json))
}
export async function encodeBackup(data: AppData) { return toBackupCode(await encodeBackupFile(data)) }
export function validateEnvelope(value: unknown): BackupResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'payload' }
  const envelope = value as Record<string, unknown>
  if (envelope.format !== 'AULOS_BACKUP') return { ok: false, reason: 'payload' }
  if (envelope.version !== 1) return { ok: false, reason: 'version' }
  if (envelope.app !== 'garden-radar') return { ok: false, reason: 'app' }
  if (typeof envelope.exportedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(envelope.exportedAt) || !Number.isFinite(Date.parse(envelope.exportedAt)) || new Date(envelope.exportedAt).toISOString().replace('.000Z', 'Z') !== envelope.exportedAt.replace('.000Z', 'Z')) return { ok: false, reason: 'payload' }
  return envelope.schemaVersion === 2 && isAppData(envelope.data) ? { ok: true, data: envelope.data } : { ok: false, reason: 'schema' }
}
function failure(error: unknown): BackupResult { return { ok: false, reason: error instanceof BackupFailure ? error.reason : 'payload' } }
export async function decodeBackupFile(bytes: Uint8Array): Promise<BackupResult> {
  try { return validateEnvelope(JSON.parse(decoder.decode(await decompressGzip(bytes)))) } catch (error) { return failure(error) }
}
export async function decodeBackup(text: string): Promise<BackupResult> {
  try {
    limit(text.length, MAX_BACKUP_CHARACTERS)
    const normalized = text.trim(); const separator = normalized.indexOf('.')
    const prefix = normalized.slice(0, separator)
    if (!/^B\d+[A-Z]$/.test(prefix)) return { ok: false, reason: 'prefix' }
    if (prefix.slice(1, -1) !== '1') return { ok: false, reason: 'version' }
    if (prefix !== BACKUP_PREFIX) return { ok: false, reason: 'app' }
    return await decodeBackupFile(fromBase64Url(normalized.slice(separator + 1)))
  } catch (error) { return failure(error) }
}
export const parseUserBackup = decodeBackup
export async function readBackupFile(file: Blob): Promise<BackupResult> {
  try {
    limit(file.size, MAX_BACKUP_CHARACTERS)
    const bytes = await readLimited(file.stream(), MAX_BACKUP_CHARACTERS)
    return bytes[0] === 31 && bytes[1] === 139 ? await decodeBackupFile(bytes) : await decodeBackup(decoder.decode(bytes))
  } catch (error) { return failure(error) }
}
