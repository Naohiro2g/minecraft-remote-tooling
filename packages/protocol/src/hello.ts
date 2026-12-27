/**
 * `hello` handshake (wire-format-design §6). One per connection; carries
 * identity / auth / build context. The reply envelope is flat and stable from
 * b1 to the final form — clients read whether `catalogHash` is filled, not
 * whether fields exist.
 */
import type { DimensionKey, DimensionRef } from './commands'

/** Build origin as an absolute `[x, y, z]` triple. */
export type Origin = readonly [x: number, y: number, z: number]

export interface HelloClient {
  name: string
  version: string
  locale?: string
}

/** Auth modes (token / pair). Concrete shape lands in a later beta. */
export interface HelloAuth {
  token?: string
}

/** Build context. Omitted means overworld at origin (200, 0, 200). */
export interface BuildContext {
  dimension?: DimensionRef
  origin?: Origin
}

/** `hello` request params (object — the only object-params method). */
export interface HelloParams {
  protocol: string
  client?: HelloClient
  auth?: HelloAuth
  build?: BuildContext
}

export interface HelloPermissions {
  online: boolean
  offline: boolean
  buildRange?: number | string
}

export const DIMENSION_CONSTANT_KEYS = [
  'y_min',
  'y_max',
  'y_steve_min',
  'y_steve_max',
  'y_ground',
  'y_sea',
  'y_lava',
  'y_cloud',
] as const

export type DimensionConstantKey = (typeof DIMENSION_CONSTANT_KEYS)[number]

/** Per-dimension height and terrain constants introduced in protocol `24.1.0`. */
export type DimensionConstants = Readonly<Record<DimensionConstantKey, number | null>>

/** Map from canonical `DimensionKey` to its eight constants. */
export type DimensionConstantsMap = Readonly<Record<DimensionKey, DimensionConstants>>

export interface HelloServer {
  name: string
  version: string
}

export interface WorldConstants {
  /** Sea level advertised as world information; not used in coordinate math. */
  y_sea: number | null
}

/**
 * `hello` reply result. `catalogHash` is always present but `null` until
 * auth + catalog arrive in a later beta. `world_constants` stays `{ y_sea }`
 * for protocol `24.0.0` compatibility; protocol `24.1.0` adds per-dimension
 * constants under the sibling `dimension_constants` map.
 */
export interface HelloResult {
  protocol: string
  mc_version: string
  supported_mc_versions: readonly string[]
  catalogHash: string | null
  world_constants: WorldConstants
  dimension_constants?: DimensionConstantsMap
  session?: string
  player?: string
  dimension: DimensionKey
  origin: Origin
  permissions?: HelloPermissions
  server?: string | HelloServer
}
