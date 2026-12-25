/** The few newer built-ins this app uses, for iOS 15 and for Android phones with an old WebView. Import before anything else. */
/* eslint-disable no-extend-native */
const add = (o: object, k: string, value: unknown) => { if (!(k in o)) Object.defineProperty(o, k, { value, writable: true, configurable: true }) }
function at(this: ArrayLike<unknown>, i: number) { const n = Math.trunc(i) || 0; return this[n < 0 ? this.length + n : n] }
add(Array.prototype, 'at', at); add(String.prototype, 'at', at)
add(Array.prototype, 'findLast', function (this: unknown[], f: (v: unknown, i: number, a: unknown[]) => unknown) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return this[i]; return undefined })
const clone = (v: unknown): unknown => Array.isArray(v) ? v.map(clone) : v instanceof Map ? new Map([...v].map(([a, b]) => [clone(a), clone(b)])) : v instanceof Set ? new Set([...v].map(clone)) : v instanceof Date ? new Date(v) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) : v
add(globalThis, 'structuredClone', clone)
export {}
