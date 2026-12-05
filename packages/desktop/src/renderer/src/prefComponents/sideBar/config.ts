import {
  Setting as GeneralIcon,
  Edit as EditorIcon,
  Document as MarkdownIcon,
  Brush as ThemeIcon,
  Picture as ImageIcon,
  Reading as SpellIcon,
  Operation as KeyBindingIcon
} from '@element-plus/icons-vue'

import preferences from '../../../../main/preferences/schema.json'
import { t } from '../../i18n'

export interface PrefCategory {
  name: string
  label: string
  icon: unknown
  path: string
}

export interface PrefCategoryGroup {
  id: string
  title: string
  items: PrefCategory[]
}

interface PreferenceSchemaEntry {
  description: string
  enum?: unknown[]
  [key: string]: unknown
}

export interface TranslatedSearchEntry {
  key: string
  category: string
  categoryEn: string
  preference: string
  preferenceEn: string
  routeCategory: string
  description: string
  enum: unknown[] | undefined
}

const preferencesSchema = preferences as unknown as Record<string, PreferenceSchemaEntry>

const VALID_ROUTES = new Set([
  'general',
  'editor',
  'markdown',
  'spelling',
  'theme',
  'image',
  'keybindings'
])

// Explicit route overrides where a preference's schema description prefix differs
// from the category page that hosts its control.
const PREF_ROUTE_OVERRIDES: Record<string, string> = {
  tabSize: 'editor',
  appearance: 'general',
  theme: 'theme',
  centerTables: 'editor'
}

export const getCategoryGroups = (): PrefCategoryGroup[] => [
  {
    id: 'workspace',
    title: t('preferences.sidebarGroups.workspace'),
    items: [
      {
        name: t('preferences.categories.general'),
        label: 'general',
        icon: GeneralIcon,
        path: '/preference/general'
      },
      {
        name: t('preferences.categories.editor'),
        label: 'editor',
        icon: EditorIcon,
        path: '/preference/editor'
      },
      {
        name: t('preferences.categories.markdown'),
        label: 'markdown',
        icon: MarkdownIcon,
        path: '/preference/markdown'
      }
    ]
  },
  {
    id: 'appearanceAndMedia',
    title: t('preferences.sidebarGroups.appearanceAndMedia'),
    items: [
      {
        name: t('preferences.categories.theme'),
        label: 'theme',
        icon: ThemeIcon,
        path: '/preference/theme'
      },
      {
        name: t('preferences.categories.image'),
        label: 'image',
        icon: ImageIcon,
        path: '/preference/image'
      },
      {
        name: t('preferences.categories.spelling'),
        label: 'spelling',
        icon: SpellIcon,
        path: '/preference/spelling'
      }
    ]
  },
  {
    id: 'shortcuts',
    title: t('preferences.sidebarGroups.shortcuts'),
    items: [
      {
        name: t('preferences.categories.keybindings'),
        label: 'keybindings',
        icon: KeyBindingIcon,
        path: '/preference/keybindings'
      }
    ]
  }
]

export const getCategory = (): PrefCategory[] =>
  getCategoryGroups().flatMap((group) => group.items)

const mapCategoryName = (categoryName: string): string => {
  switch (categoryName) {
    case 'General':
      return 'general'
    case 'Editor':
      return 'editor'
    case 'Markdown':
      return 'markdown'
    case 'Theme':
      return 'theme'
    case 'Image':
      return 'image'
    case 'View':
      return 'view'
    case 'Searcher':
      return 'searcher'
    case 'Watcher':
      return 'watcher'
    case 'Spelling':
      return 'spelling'
    case 'Custom CSS':
      return 'custom css'
    default:
      return categoryName.toLowerCase().replace(/\s+/g, '-')
  }
}

const parseDescription = (description: string): [string, string] => {
  const doubleIdx = description.indexOf('--')
  if (doubleIdx !== -1) {
    return [description.slice(0, doubleIdx), description.slice(doubleIdx + 2)]
  }
  // Some schema entries (e.g. Markdown-Enable ...) use a single hyphen separator.
  const singleMatch = /^([A-Za-z ]+?)-(.+)$/.exec(description)
  if (singleMatch) {
    return [singleMatch[1], singleMatch[2]]
  }
  return [description, description]
}

export const getTranslatedSearchContent = (): TranslatedSearchEntry[] => {
  const result: TranslatedSearchEntry[] = []
  for (const k of Object.keys(preferencesSchema)) {
    const entry = preferencesSchema[k]
    if (!entry) continue
    const { description, enum: enums } = entry
    if (description.endsWith('--internal')) continue

    const [category, rawPreference] = parseDescription(description)
    const categoryName = category.trim()
    const mappedCategory = mapCategoryName(categoryName)
    const routeCandidate = PREF_ROUTE_OVERRIDES[k] ?? mappedCategory
    const routeCategory = VALID_ROUTES.has(routeCandidate) ? routeCandidate : 'general'

    const categoryKey = `preferences.search.categories.${routeCategory === 'general' || routeCategory === mappedCategory ? mappedCategory : routeCategory}`
    const translatedCategory = t(categoryKey) || t(`preferences.categories.${routeCategory}`) || categoryName
    const englishPreference = rawPreference || description
    const translatedPreference = t(`preferences.search.items.${k}`) || englishPreference

    result.push({
      key: k,
      category: translatedCategory,
      categoryEn: categoryName,
      preference: translatedPreference,
      preferenceEn: englishPreference,
      routeCategory,
      description,
      enum: enums
    })
  }
  return result
}
