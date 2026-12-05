<template>
  <div class="pref-general">
    <h4>{{ t('preferences.general.title') }}</h4>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.general.interface.title') }}
        </h6>
      </template>
      <template #children>
        <cur-select
          data-pref-key="language"
          :description="t('preferences.general.misc.language.title')"
          :value="language"
          :options="getLanguageOptions()"
          :on-change="(value) => onSelectChange('language', value)"
        />
        <cur-select
          data-pref-key="appearance"
          class="appearance-select"
          :description="t('preferences.general.appearance.label')"
          :value="appearance"
          :options="appearanceOptions"
          :on-change="(value) => onSelectChange('appearance', value)"
        />
        <cur-select
          data-pref-key="zoom"
          :description="t('preferences.general.window.zoom')"
          :value="zoom"
          :options="zoomOptions"
          :on-change="(value) => onSelectChange('zoom', value)"
        />
        <cur-select
          v-if="!isMac"
          data-pref-key="titleBarStyle"
          :description="t('preferences.general.window.titleBarStyle.title')"
          :notes="t('preferences.general.window.requiresRestart')"
          :value="titleBarStyle"
          :options="getTitleBarStyleOptions()"
          :on-change="(value) => onSelectChange('titleBarStyle', value)"
        />
        <bool
          data-pref-key="hideScrollbar"
          :description="t('preferences.general.window.hideScrollbars')"
          :bool="hideScrollbar"
          :on-change="(value) => onSelectChange('hideScrollbar', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.general.startup.title') }}
        </h6>
      </template>
      <template #children>
        <h6 data-pref-key="restoreLayoutState">
          {{ t('preferences.general.startup.layoutOptions') }}
        </h6>
        <section>
          <el-radio-group
            v-model="restoreLayoutState"
            class="startup-action-ctrl"
          >
            <el-radio :label="true">
              {{ t('preferences.general.startup.restorePreviousState') }}
            </el-radio>
            <el-radio :label="false">
              {{ t('preferences.general.startup.openBlankState') }}
            </el-radio>
          </el-radio-group>
        </section>
        <h6 data-pref-key="startUpAction">
          {{ t('preferences.general.startup.startupFilesFolders') }}
        </h6>
        <section>
          <el-radio-group
            v-model="startUpAction"
            class="startup-action-ctrl"
          >
            <el-radio label="restoreAll">
              {{ t('preferences.general.startup.restoreAll') }}
            </el-radio>
            <el-radio label="openLastFolder">
              {{ t('preferences.general.startup.openLastFolder') }}
            </el-radio>
            <div data-pref-key="defaultDirectoryToOpen">
              <el-radio label="folder">
                {{ t('preferences.general.startup.openDefaultDirectory') }}<span>: {{ defaultDirectoryToOpen }}</span>
              </el-radio>
              <el-button
                size="small"
                @click="selectDefaultDirectoryToOpen"
              >
                {{ t('preferences.general.startup.selectFolder') }}
              </el-button>
            </div>
            <div>
              <el-radio label="blank">
                {{ t('preferences.general.startup.openBlankPage') }}
              </el-radio>
            </div>
          </el-radio-group>
        </section>
        <bool
          data-pref-key="openFilesInNewWindow"
          :description="t('preferences.general.window.openFilesInNewWindow')"
          :bool="openFilesInNewWindow"
          :on-change="(value) => onSelectChange('openFilesInNewWindow', value)"
        />
        <bool
          data-pref-key="openFolderInNewWindow"
          :description="t('preferences.general.window.openFoldersInNewWindow')"
          :bool="openFolderInNewWindow"
          :on-change="(value) => onSelectChange('openFolderInNewWindow', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.general.autoSave.title') }}
        </h6>
      </template>
      <template #children>
        <bool
          data-pref-key="autoSave"
          :description="t('preferences.general.autoSave.description')"
          :bool="autoSave"
          :on-change="(value) => onSelectChange('autoSave', value)"
        />
        <range
          data-pref-key="autoSaveDelay"
          :description="t('preferences.general.autoSave.delayDescription')"
          :value="autoSaveDelay"
          :min="1000"
          :max="10000"
          unit="ms"
          :step="100"
          :disable="!autoSave"
          :on-change="(value) => onSelectChange('autoSaveDelay', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.general.sidebar.title') }}
        </h6>
      </template>
      <template #children>
        <bool
          data-pref-key="openedFilesInSidebar"
          :description="t('preferences.general.sidebar.showOpenedFiles')"
          :bool="openedFilesInSidebar"
          :on-change="(value) => onSelectChange('openedFilesInSidebar', value)"
        />
        <bool
          data-pref-key="autoRevealInSidebar"
          :description="t('preferences.general.sidebar.autoReveal')"
          :bool="autoRevealInSidebar"
          :on-change="(value) => onSelectChange('autoRevealInSidebar', value)"
        />
        <bool
          data-pref-key="wordWrapInToc"
          :description="t('preferences.general.sidebar.wrapTextInToc')"
          :bool="wordWrapInToc"
          :on-change="(value) => onSelectChange('wordWrapInToc', value)"
        />
        <cur-select
          data-pref-key="fileSortBy"
          :description="t('preferences.general.sidebar.fileSortBy.title')"
          :value="fileSortBy"
          :options="getFileSortByOptions()"
          :on-change="(value) => onSelectChange('fileSortBy', value)"
        />
        <cur-select
          data-pref-key="fileSortOrder"
          :description="t('preferences.general.sidebar.fileSortOrder.title')"
          :value="fileSortOrder"
          :options="getFileSortOrderOptions(String(fileSortBy))"
          :on-change="(value) => onSelectChange('fileSortOrder', value)"
        />
        <text-box
          data-pref-key="treePathExcludePatterns"
          :description="t('preferences.general.sidebar.excludePatterns')"
          :notes="t('preferences.general.sidebar.excludePatternsNotes')"
          :input="projectPaths.join(',')"
          :on-change="(value) => onSelectChange('treePathExcludePatterns', value.split(','))"
          more="https://github.com/isaacs/minimatch"
        />
      </template>
    </compound>

    <!-- Beside `<bool>` rather than on `compound`'s `notes` prop: the status needs its own
         markup for the button, and outside the switch it stays readable while it is greyed. -->
    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.general.pandoc.title') }}
        </h6>
      </template>
      <template #children>
        <bool
          data-pref-key="showPandocConvert"
          :description="t('preferences.general.pandoc.description')"
          :detailed-description="t('preferences.general.pandoc.detailedDescription')"
          :bool="showPandocConvert"
          :disable="pandocDisabled"
          :on-change="(value) => onSelectChange('showPandocConvert', value)"
        />
        <div class="notes">
          {{ pandocStatus }}
          <el-button
            class="pandoc-recheck"
            size="small"
            :loading="isProbing"
            @click="probePandoc"
          >
            {{ t('preferences.general.pandoc.recheck') }}
          </el-button>
        </div>
      </template>
    </compound>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore } from '@/store/preferences'
import type { PreferencesState } from '@/store/preferences'
import Compound from '../common/compound/index.vue'
import Range from '../common/range/index.vue'
import CurSelect from '../common/select/index.vue'
import Bool from '../common/bool/index.vue'
import textBox from '../common/textBox/index.vue'
import { pandocSwitchState } from './pandoc'
import type { PandocCommandInfo } from '@shared/types/pandoc'
import { isMac } from '@/util'

import {
  getTitleBarStyleOptions,
  zoomOptions,
  getFileSortByOptions,
  getFileSortOrderOptions,
  getLanguageOptions
} from './config'

const { t } = useI18n()
const appearanceOptions = computed(() =>
  ['system', 'light', 'dark'].map((value) => ({
    value,
    label: t(`preferences.general.appearance.${value}`)
  }))
)
const preferenceStore = usePreferencesStore()

const {
  appearance,
  autoSave,
  autoSaveDelay,
  titleBarStyle,
  defaultDirectoryToOpen,
  openFilesInNewWindow,
  openFolderInNewWindow,
  treePathExcludePatterns: projectPaths,
  zoom,
  hideScrollbar,
  wordWrapInToc,
  fileSortBy,
  fileSortOrder,
  language,
  openedFilesInSidebar,
  autoRevealInSidebar,
  showPandocConvert
} = storeToRefs(preferenceStore)

const pandocProbe = ref<PandocCommandInfo | null>(null)
const isProbing = ref(false)

const pandocSwitch = computed(() => pandocSwitchState(pandocProbe.value, showPandocConvert.value))

const pandocStatus = computed<string>(() => {
  const { note, path } = pandocSwitch.value
  if (!note) return ''
  return path ? t(note, { path }) : t(note)
})

const pandocDisabled = computed<boolean>(() => pandocSwitch.value.disabled)

const probePandoc = async(): Promise<void> => {
  isProbing.value = true
  try {
    pandocProbe.value = await window.electron.ipcRenderer.invoke('mt::pandoc::command')
  } catch {
    pandocProbe.value = { command: null }
  } finally {
    isProbing.value = false
  }
}

onMounted(async() => {
  await probePandoc()
})

const startUpAction = computed<string>({
  get: () => preferenceStore.startUpAction,
  set: (value: string) => {
    const type = 'startUpAction'
    preferenceStore.SET_SINGLE_PREFERENCE({ type, value })
  }
})

const restoreLayoutState = computed<boolean>({
  get: () => preferenceStore.restoreLayoutState,
  set: (value: boolean) => {
    const type = 'restoreLayoutState'
    preferenceStore.SET_SINGLE_PREFERENCE({ type, value })
  }
})

const onSelectChange = (type: keyof PreferencesState, value: unknown): void => {
  preferenceStore.SET_SINGLE_PREFERENCE({ type, value })
}

const selectDefaultDirectoryToOpen = (): void => {
  preferenceStore.SELECT_DEFAULT_DIRECTORY_TO_OPEN()
}
</script>

<style scoped>
.pref-general .startup-action-ctrl div {
  display: flex;
  align-items: center;
}
.pref-general .startup-action-ctrl {
  font-size: 14px;
  user-select: none;
  color: var(--editorColor);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-bottom: 10px;
}

.pref-general .startup-action-ctrl .el-button--small {
  margin-left: 10px;
}

.pref-general :deep(.pref-compound-body > h6) {
  margin: 12px 0 6px;
  font-size: 13px;
  color: var(--editorColor80);
}

.pref-general .pandoc-recheck {
  margin-left: 8px;
}
</style>
