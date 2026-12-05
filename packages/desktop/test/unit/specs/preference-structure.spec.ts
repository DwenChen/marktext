import { describe, expect, it, vi } from 'vitest'

vi.mock('../../../src/renderer/src/i18n', () => ({
  t: (key: string) => key
}))

import {
  getCategory,
  getCategoryGroups,
  getTranslatedSearchContent
} from '../../../src/renderer/src/prefComponents/sideBar/config'

describe('preferences menu structure', () => {
  it('groups categories cleanly while keeping the flat category list intact', () => {
    const groups = getCategoryGroups()
    expect(groups.map((g) => g.id)).toEqual(['workspace', 'appearanceAndMedia', 'shortcuts'])

    const flat = getCategory()
    expect(flat.map((c) => c.label)).toEqual([
      'general',
      'editor',
      'markdown',
      'theme',
      'image',
      'spelling',
      'keybindings'
    ])
  })

  it('routes consolidated search entries to the pages that host them', () => {
    const entries = getTranslatedSearchContent()
    const byKey = new Map(entries.map((entry) => [entry.key, entry]))

    expect(byKey.get('tabSize')?.routeCategory).toBe('editor')
    expect(byKey.get('appearance')?.routeCategory).toBe('general')
    expect(byKey.get('theme')?.routeCategory).toBe('theme')
    expect(byKey.get('centerTables')?.routeCategory).toBe('editor')
    expect(byKey.get('texMathDollars')?.routeCategory).toBe('markdown')
    expect(byKey.get('spellcheckerEnabled')?.routeCategory).toBe('spelling')
    expect(byKey.get('imageInsertAction')?.routeCategory).toBe('image')
  })
})
