<template>
  <div class="pref-image">
    <h4>{{ t('preferences.image.title') }}</h4>
    <Compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.image.defaultBehavior') }}
        </h6>
      </template>
      <template #children>
        <CurSelect
          data-pref-key="imageInsertAction"
          :value="imageInsertAction"
          :options="imageActions"
          :on-change="(value) => onSelectChange('imageInsertAction', value)"
        />
      </template>
    </Compound>
    <Compound v-if="imageInsertAction === 'folder' || imageInsertAction === 'path'">
      <template #children>
        <FolderSetting />
      </template>
    </Compound>
    <Compound v-if="imageInsertAction === 'upload'">
      <template #children>
        <Uploader />
      </template>
    </Compound>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { usePreferencesStore } from '@/store/preferences'
import type { PreferencesState } from '@/store/preferences'
import Compound from '../common/compound/index.vue'
import Uploader from './components/uploader/index.vue'
import CurSelect from '../common/select/index.vue'
import FolderSetting from './components/folderSetting/index.vue'
import { getImageActions } from './config'

const { t } = useI18n()

const preferenceStore = usePreferencesStore()

const { imageInsertAction } = storeToRefs(preferenceStore)

const imageActions = computed(() => getImageActions())

const onSelectChange = (type: keyof PreferencesState, value: unknown): void => {
  preferenceStore.SET_SINGLE_PREFERENCE({ type, value })
}
</script>

<style scoped>
.pref-image :deep(.pref-select-item) {
  margin: 4px 0;
}
</style>
