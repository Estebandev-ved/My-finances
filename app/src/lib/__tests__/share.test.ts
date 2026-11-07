import { describe, expect, it } from 'vitest'
import { inviteMessage } from '../share'

describe('invitar a un amigo', () => {
  it('cuenta el nivel y la racha, sin montos', () => {
    const m = inviteMessage(6, 12)
    expect(m).toContain('nivel 6')
    expect(m).toContain('12 días de racha')
    expect(m).not.toMatch(/\$/)
  })

  it('con poca racha, solo el nivel', () => {
    expect(inviteMessage(1, 0)).not.toContain('racha')
    expect(inviteMessage(1, 1)).not.toContain('racha')
  })
})
