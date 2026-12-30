import {
  deleteByAddress, filterKeys, forcePathInObject, objFilterUndefinedRecursive,
  objForceWrite, objForceWriteIfNotSet, revertObjectKeysAndValues, unflattenObject
} from './object-utils'

describe('revertObjectKeysAndValues', () => {
  it('should revert keys and values for string keys and number values', () => {
    const input = { a: 1, b: 2, c: 3 }
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({ 1: 'a', 2: 'b', 3: 'c' })
  })

  it('should revert keys and values for string keys and string values', () => {
    const input = { a: 'x', b: 'y', c: 'z' }
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({ x: 'a', y: 'b', z: 'c' })
  })

  it('should revert keys and values for string keys and number values (mixed)', () => {
    const input = { a: 1, b: 'test', c: 42 }
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({ 1: 'a', test: 'b', 42: 'c' })
  })

  it('should handle empty object', () => {
    const input = {}
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({})
  })

  it('should handle single key-value pair', () => {
    const input = { key: 'value' }
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({ value: 'key' })
  })

  it('should preserve types correctly', () => {
    const input = { a: 1, b: 2 } as const
    const result = revertObjectKeysAndValues(input)
    // Type check: result should have keys 1 and 2, values 'a' and 'b'
    expect(result[1]).toBe('a')
    expect(result[2]).toBe('b')
  })

  it('should handle numeric keys', () => {
    const input = { 1: 'a', 2: 'b', 3: 'c' }
    const result = revertObjectKeysAndValues(input)
    expect(result).toEqual({ a: '1', b: '2', c: '3' })
  })

  it('should handle duplicate values by keeping the last one', () => {
    const input = { a: 1, b: 1, c: 2 }
    const result = revertObjectKeysAndValues(input)
    // When values are duplicated, the last key overwrites
    expect(result[1]).toBe('b')
    expect(result[2]).toBe('c')
    expect(Object.keys(result)).toHaveLength(2)
  })

  it('should handle symbol values', () => {
    const sym1 = Symbol('test1')
    const sym2 = Symbol('test2')
    const input = { a: sym1, b: sym2 }
    const result = revertObjectKeysAndValues(input)
    expect(result[sym1]).toBe('a')
    expect(result[sym2]).toBe('b')
  })
})

describe('objForceWrite', () => {
  afterEach(() => {
    delete (Object.prototype as any).polluted
    delete (Array.prototype as any).polluted
  })

  it.each([
    ['__proto__', {}, {}],
    ['__proto__.polluted', {}, {}],
    ['[__proto__.polluted', {}, {}],
    ['a.__proto__.polluted', { a: { b: 1 } }, { a: { b: 1 } }],
    ['a[0].__proto__.polluted', { a: [{}] }, { a: [{}] }],
    ['a.__proto__.polluted', { a: [] }, { a: [] }],
  ])('should not write to a prototype with address %s', (addr, obj, expected) => {
    expect(objForceWrite(obj, addr, { polluted: true })).toEqual(expected)
    expect(obj).not.toHaveProperty('polluted')
    expect({}).not.toHaveProperty('polluted')
    expect([]).not.toHaveProperty('polluted')
  })

  it('should not write to a prototype when called by other functions', () => {
    objForceWriteIfNotSet({}, '__proto__.polluted', true)
    expect({}).not.toHaveProperty('polluted')
    forcePathInObject({}, '__proto__.polluted.a')
    expect({}).not.toHaveProperty('polluted')
    expect(unflattenObject({ '__proto__.polluted': true, a: 1 })).toEqual({ a: 1 })
    expect({}).not.toHaveProperty('polluted')
    const parsedJson = JSON.parse('{ "__proto__": { "polluted": true }, "a": { "__proto__": { "polluted": true } }, "b": 1 }')
    expect(objFilterUndefinedRecursive(parsedJson)).toEqual({ a: {}, b: 1 })
    expect({}).not.toHaveProperty('polluted')
  })

  it('should still write keys named constructor and prototype', () => {
    expect(objForceWrite({}, 'constructor', 'a')).toHaveProperty('constructor', 'a')
    expect(objForceWrite({}, 'prototype.constructor', 'a')).toHaveProperty('prototype.constructor', 'a')
  })
})

describe('deleteByAddress', () => {
  const proto = Object.prototype as any

  beforeEach(() => { proto.shared = true })
  afterEach(() => { delete proto.shared })

  it.each([
    '__proto__.shared',
    '[__proto__].shared',
    'a.__proto__.shared',
    'constructor.prototype.shared',
  ])('should not delete from a prototype with address %s', addr => {
    deleteByAddress({ a: {} }, addr)
    expect(proto.shared).toBe(true)
  })

  it('should not delete from a prototype when called by filterKeys', () => {
    const parsedJson = JSON.parse('{ "a": 1, "__proto__": { "shared": 1 } }')
    expect(filterKeys(parsedJson, (key: string) => key === 'a')).toEqual({ a: 1 })
    expect(proto.shared).toBe(true)
  })

  it('should still delete own keys with these names', () => {
    const parsedJson = JSON.parse('{ "constructor": { "a": 1, "b": 2 }, "__proto__": { "a": 1, "b": 2 } }')
    deleteByAddress(parsedJson, 'constructor.a')
    deleteByAddress(parsedJson, '__proto__.a')
    expect(JSON.stringify(parsedJson)).toBe('{"constructor":{"b":2},"__proto__":{"b":2}}')
    deleteByAddress(parsedJson, '__proto__')
    expect(JSON.stringify(parsedJson)).toBe('{"constructor":{"b":2}}')
  })
})
