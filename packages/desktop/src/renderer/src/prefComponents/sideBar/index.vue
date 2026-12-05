<template>
  <div class="pref-sidebar">
    <h3 class="title">
      {{ t('preferences.title') }}
    </h3>
    <section class="search-wrapper">
      <el-autocomplete
        v-model="state"
        popper-class="pref-autocomplete"
        :fetch-suggestions="querySearch"
        :placeholder="t('preferences.search.placeholder')"
        :trigger-on-focus="false"
        @select="handleSelect"
      >
        <template #suffix>
          <Search
            width="16"
            height="16"
          />
        </template>
        <template #default="{ item }">
          <div class="name">
            {{ item.category }}
          </div>
          <span class="addr">{{ item.preference }}</span>
        </template>
      </el-autocomplete>
    </section>
    <section class="category">
      <div
        v-for="group of categoryGroups"
        :key="group.id"
        class="category-group"
      >
        <div class="category-group-title">
          {{ group.title }}
        </div>
        <div
          v-for="c of group.items"
          :key="c.label"
          class="item"
          :class="{ active: c.label === currentCategory }"
          @click="handleCategoryItemClick(c)"
        >
          <component :is="c.icon" />
          <span>{{ c.name }}</span>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import {
  getCategoryGroups,
  getTranslatedSearchContent,
  type PrefCategory,
  type TranslatedSearchEntry
} from './config'

const { t, locale } = useI18n()

const router = useRouter()
const route = useRoute()

const currentCategory = ref<string>('general')
const searchEntries = ref<TranslatedSearchEntry[]>([])
const state = ref<string>('')
const categoryGroups = computed(() => getCategoryGroups())

watch(
  () => route.name,
  (newRouteName) => {
    currentCategory.value = newRouteName ? String(newRouteName) : 'general'
  }
)

watch(locale, () => {
  searchEntries.value = getTranslatedSearchContent()
})

const querySearch = (queryString: string, cb: (results: TranslatedSearchEntry[]) => void): void => {
  const results = queryString
    ? searchEntries.value.filter(createFilter(queryString))
    : searchEntries.value
  cb(results)
}

const createFilter = (queryString: string): ((entry: TranslatedSearchEntry) => boolean) => {
  const q = queryString.toLowerCase()
  return (entry: TranslatedSearchEntry): boolean => {
    const fields = [
      entry.preference,
      entry.category,
      entry.preferenceEn,
      entry.categoryEn
    ]
      .filter(Boolean)
      .map((s) => String(s).toLowerCase())
    return fields.some((f) => f.includes(q))
  }
}

const handleSelect = (item: Record<string, unknown>): void => {
  const entry = item as unknown as Partial<TranslatedSearchEntry>
  const target = entry?.routeCategory || 'general'
  router
    .push({
      path: `/preference/${target}`,
      query: entry?.key ? { focus: entry.key } : undefined
    })
    .catch(() => {})
}

const handleCategoryItemClick = (item: PrefCategory): void => {
  if (item.label !== currentCategory.value) {
    router.push({
      path: item.path
    })
  }
}

const onIpcCategoryChange = (_event: unknown, category: unknown): void => {
  const categoryName = typeof category === 'string' ? category : ''
  const validRoute =
    categoryName &&
    router.getRoutes().findIndex((r) => r.path.endsWith(`/${categoryName}`)) !== -1
  if (validRoute) {
    router.push({
      path: `/preference/${categoryName}`
    })
  }
}

onMounted(() => {
  searchEntries.value = getTranslatedSearchContent()
  currentCategory.value = route.name ? String(route.name) : 'general'
  window.electron.ipcRenderer.on('settings::change-tab', onIpcCategoryChange)
})

onUnmounted(() => {
  window.electron.ipcRenderer.removeAllListeners('settings::change-tab')
})
</script>

<style>
.pref-sidebar {
  -webkit-app-region: drag;
  display: flex;
  flex-direction: column;
  background: var(--sideBarBgColor);
  width: var(--prefSideBarWidth);
  height: 100vh;
  padding-top: 24px;
  box-sizing: border-box;
  & h3 {
    margin: 0;
    font-size: 20px;
    font-weight: normal;
    text-align: center;
    color: var(--sideBarColor);
  }
}
.search-wrapper {
  -webkit-app-region: no-drag;
  padding: 0 16px;
  margin: 18px 0 12px;
}
.el-autocomplete {
  width: 100%;

  & .el-input__wrapper {
    background: transparent;
  }

  & .el-input__inner {
    border: none;
    background: transparent;
    height: 28px;
    line-height: 28px;
    font-size: 13px;
  }
}
.pref-autocomplete {
  background: var(--floatBgColor);
  border-color: var(--floatBorderColor);
  & .el-autocomplete-suggestion__wrap li:hover {
    background: var(--floatHoverColor);
  }
  & .popper__arrow {
    display: none;
  }
  & li {
    line-height: normal;
    padding: 7px;
    opacity: 0.8;

    & .name {
      text-overflow: ellipsis;
      overflow: hidden;
      font-weight: 600;
      color: var(--editorColor80);
    }
    & .addr {
      font-size: 12px;
      color: var(--editorColor);
    }

    & .highlighted .addr {
      color: var(--editorColor);
    }
  }
}
.category {
  -webkit-app-region: no-drag;
  overflow-y: auto;
  padding-bottom: 16px;
  & .category-group {
    margin-bottom: 10px;
  }
  & .category-group:not(:last-child) {
    padding-bottom: 8px;
    border-bottom: 1px solid var(--editorColor04);
  }
  & .category-group-title {
    padding: 4px 16px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--editorColor50);
    user-select: none;
  }
  & .item {
    width: 100%;
    height: 36px;
    font-size: 15px;
    color: var(--sideBarColor);
    padding-left: 16px;
    box-sizing: border-box;
    display: flex;
    flex-direction: row;
    align-items: center;
    cursor: pointer;
    position: relative;
    user-select: none;
    & > svg {
      width: 17px;
      height: 17px;
      color: var(--sideBarColor);
      margin-right: 12px;
    }
    &.active > svg {
      color: var(--sideBarTitleColor);
    }
    &:hover {
      background: var(--sideBarItemHoverBgColor);
    }
    &::before {
      content: '';
      width: 4px;
      height: 0;
      background: var(--highlightThemeColor);
      position: absolute;
      left: 0;
      border-top-right-radius: 3px;
      border-bottom-right-radius: 3px;
      transition: height 0.25s ease-in-out;
      top: 50%;
      transform: translateY(-50%);
    }
    &.active {
      color: var(--sideBarTitleColor);
      font-weight: 500;
    }
    &.active::before {
      height: 100%;
    }
  }
}
</style>
