import { describe, expect, it } from 'vitest'
import { formatRecipeTime, MAX_RECIPE_MINUTES, parseRecipeLink, parseRecipeTime, safeRecipeLink } from '../../src/lib/recipeExtras'

describe('formatRecipeTime', () => {
  it('menos de una hora: solo minutos', () => expect(formatRecipeTime(45)).toBe('45min'))
  it('horas y minutos', () => expect(formatRecipeTime(90)).toBe('1h 30min'))
  it('horas justas sin «0min»', () => expect(formatRecipeTime(120)).toBe('2h'))
  it('valores no válidos (copia editada a mano) no pintan nada', () => {
    expect(formatRecipeTime(-90)).toBe('')
    expect(formatRecipeTime(45.5)).toBe('')
    expect(formatRecipeTime(undefined)).toBe('')
    expect(formatRecipeTime(MAX_RECIPE_MINUTES + 1)).toBe('')
  })
})

describe('parseRecipeTime', () => {
  it('suma horas y minutos', () => expect(parseRecipeTime('1', '15')).toEqual({ ok: true, value: 75 }))
  it('60 minutos pasan a una hora', () => {
    const r = parseRecipeTime('1', '60')
    expect(r).toEqual({ ok: true, value: 120 })
    expect(formatRecipeTime(r.ok ? r.value : undefined)).toBe('2h')
  })
  it('admite decimales con punto o coma', () => {
    expect(parseRecipeTime('1.5', '')).toEqual({ ok: true, value: 90 })
    expect(parseRecipeTime('1,5', '')).toEqual({ ok: true, value: 90 })
  })
  it('vacío o cero = sin tiempo (se borra)', () => {
    expect(parseRecipeTime('', '')).toEqual({ ok: true })
    expect(parseRecipeTime('0', '0')).toEqual({ ok: true })
  })
  it('negativo, texto o más del tope = error (no borra el guardado)', () => {
    expect(parseRecipeTime('', '-10').ok).toBe(false)
    expect(parseRecipeTime('x', '5').ok).toBe(false)
    expect(parseRecipeTime('99999', '').ok).toBe(false)
    expect(parseRecipeTime('', String(MAX_RECIPE_MINUTES)).ok).toBe(true)
  })
})

describe('enlaces', () => {
  it('añade https a lo que no tiene esquema', () => {
    expect(parseRecipeLink(' youtu.be/abc ')).toEqual({ ok: true, value: 'https://youtu.be/abc' })
    expect(parseRecipeLink('localhost:8080/x')).toEqual({ ok: true, value: 'https://localhost:8080/x' })
  })
  it('respeta http(s) y el vacío', () => {
    expect(parseRecipeLink('http://a.es')).toEqual({ ok: true, value: 'http://a.es' })
    expect(parseRecipeLink('  ')).toEqual({ ok: true })
  })
  it('otro esquema es error', () => {
    expect(parseRecipeLink('ftp://a.es').ok).toBe(false)
    expect(parseRecipeLink('javascript:alert(1)').ok).toBe(false)
    expect(parseRecipeLink('intent://x').ok).toBe(false)
  })
  it('solo abre http(s)', () => {
    expect(safeRecipeLink('javascript://x%0Aalert(1)')).toBeUndefined()
    expect(safeRecipeLink('https://a.es')).toBe('https://a.es')
  })
})
