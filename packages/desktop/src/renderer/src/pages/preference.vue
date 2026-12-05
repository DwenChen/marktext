<template>
  <div class="pref-container">
    <title-bar v-if="showCustomTitleBar" />
    <side-bar />
    <div
      class="pref-content"
      :class="{ frameless: titleBarStyle === 'custom' || isMac }"
    >
      <div
        v-if="!showCustomTitleBar"
        class="title-bar"
      />
      <router-view class="pref-setting" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, onMounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { usePreferencesStore } from '@/store/preferences'
import { storeToRefs } from 'pinia'
import TitleBar from '@/prefComponents/common/titlebar.vue'
import SideBar from '@/prefComponents/sideBar/index.vue'
import { addAppearanceStyle } from '@/util/theme'
import { isMac } from '@/util'

// Store
const preferencesStore = usePreferencesStore()
const route = useRoute()

// Computed properties
const { resolvedAppearance, titleBarStyle } = storeToRefs(preferencesStore)

const showCustomTitleBar = computed<boolean>(() => {
  // Always show the custom title bar on macOS to provide a close button
  if (isMac) {
    return true
  }
  return titleBarStyle.value === 'custom'
})

// Watchers
watch(resolvedAppearance, (newValue, oldValue) => {
  if (newValue !== oldValue) {
    addAppearanceStyle(newValue)
  }
})

let focusHighlightTimer: ReturnType<typeof setTimeout> | null = null
const highlightFocusedPreference = async(key: unknown): Promise<void> => {
  if (typeof key !== 'string' || !key) return
  await nextTick()
  const target = document.querySelector<HTMLElement>(`[data-pref-key="${CSS.escape(key)}"]`)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  target.classList.remove('pref-search-highlight')
  void target.offsetWidth
  target.classList.add('pref-search-highlight')
  if (focusHighlightTimer) clearTimeout(focusHighlightTimer)
  focusHighlightTimer = setTimeout(() => {
    target.classList.remove('pref-search-highlight')
  }, 1600)
}

watch(
  () => [route.fullPath, route.query.focus],
  ([, focusKey]) => {
    if (focusKey) {
      void highlightFocusedPreference(focusKey)
    }
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  preferencesStore.ASK_FOR_USER_PREFERENCE()
})
</script>

<style>
.pref-info-button {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: 4px;
  padding: 2px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--iconColor);
  cursor: help;
}
.pref-info-button:focus-visible {
  outline: 1px solid var(--themeColor);
}
.pref-info-button svg {
  margin: 0 !important;
  cursor: inherit !important;
}
.pref-info-tooltip {
  max-width: 360px;
  white-space: pre-line;
}
.pref-container {
  --prefSideBarWidth: 220px;

  width: 100vw;
  height: 100vh;
  max-width: 100vw;
  max-height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  background: var(--editorBgColor);

  & h1,
  & h2,
  & h3,
  & h4,
  & h5,
  & h6 {
    color: var(--editorColor);
    font-weight: 500;
    line-height: 1.4;
  }

  & h4 {
    margin: 0;
    font-size: 18px;
  }

  & h5 {
    font-size: 15px;
  }

  & h6 {
    font-size: 15px;
  }

  & .notes {
    display: block;
    margin: 8px 0 0;
    font-style: italic;
    font-size: 12px;
    color: var(--editorColor80);
    /* A Windows path is one unbreakable token, so without this it widens `.pref-content`. */
    overflow-wrap: anywhere;
  }

  & .pref-content {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    max-width: calc(100vw - var(--prefSideBarWidth));
    & .title-bar {
      width: 100%;
      height: var(--titleBarHeight);
      position: fixed;
      top: 0;
      right: 0;
      -webkit-app-region: drag;
    }
    & .pref-setting {
      padding: 32px 40px 48px;
      padding-top: calc(var(--titleBarHeight) + 16px);
      flex: 1;
      height: calc(100vh - var(--titleBarHeight));
      overflow: auto;
    }
    & .pref-setting > * {
      max-width: 780px;
    }
    & span,
    & div,
    & h1,
    & h2,
    & h3,
    & h4,
    & h5,
    & h6 {
      user-select: none;
    }
  }
  & .pref-content.frameless .pref-setting {
    /* Move the scrollbar below the titlebar */
    margin-top: var(--titleBarHeight);
    padding-top: 16px;
  }
}

.pref-search-highlight {
  animation: pref-highlight-pulse 1.6s ease-out;
  border-radius: 6px;
}

@keyframes pref-highlight-pulse {
  0% {
    background-color: var(--selectionColor);
    box-shadow: 0 0 0 4px var(--selectionColor);
  }
  100% {
    background-color: transparent;
    box-shadow: 0 0 0 0 transparent;
  }
}
</style>
