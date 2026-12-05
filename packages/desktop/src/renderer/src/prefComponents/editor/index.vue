<template>
  <div class="pref-editor">
    <h4>{{ t('preferences.editor.title') }}</h4>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.editor.layout.title') }}
        </h6>
      </template>
      <template #children>
        <div class="typography-note-row">
          <p class="notes">
            {{ t('preferences.theme.typographyNotes') }}
          </p>
          <el-button
            size="small"
            link
            type="primary"
            @click="openThemeSettings"
          >
            {{ t('preferences.editor.layout.openTheme') }}
          </el-button>
        </div>
        <text-box
          data-pref-key="editorLineWidth"
          :description="t('preferences.editor.textEditor.maxWidth')"
          :notes="t('preferences.editor.textEditor.maxWidthNotes')"
          :input="editorLineWidth"
          default-value="800px / 80ch / 60%"
          :regex-validator="/^(?:$|[0-9]+(?:ch|px|%)$)/"
          :error-message="t('preferences.editor.textEditor.maxWidthInvalid')"
          :on-change="(value) => onSelectChange('editorLineWidth', value)"
        />
        <cur-select
          data-pref-key="textDirection"
          :description="t('preferences.editor.misc.textDirection.title')"
          :value="textDirection"
          :options="getTextDirectionOptions()"
          :on-change="(value) => onSelectChange('textDirection', value)"
        />
        <bool
          data-pref-key="centerTables"
          class="center-tables-setting"
          :description="t('preferences.editor.textEditor.centerTables')"
          :detailed-description="t('preferences.editor.textEditor.centerTablesDetail')"
          :bool="centerTables"
          :on-change="(value) => onSelectChange('centerTables', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.editor.assistance.title') }}
        </h6>
      </template>
      <template #children>
        <bool
          data-pref-key="autoPairBracket"
          :description="t('preferences.editor.writingBehavior.autoCloseBrackets')"
          :bool="autoPairBracket"
          :on-change="(value) => onSelectChange('autoPairBracket', value)"
        />
        <bool
          data-pref-key="autoPairMarkdownSyntax"
          :description="t('preferences.editor.writingBehavior.autoCompleteMarkdown')"
          :bool="autoPairMarkdownSyntax"
          :on-change="(value) => onSelectChange('autoPairMarkdownSyntax', value)"
        />
        <bool
          data-pref-key="autoPairQuote"
          :description="t('preferences.editor.writingBehavior.autoCloseQuotes')"
          :bool="autoPairQuote"
          :on-change="(value) => onSelectChange('autoPairQuote', value)"
        />
        <bool
          data-pref-key="autoCheck"
          :description="t('preferences.editor.misc.autoCheck')"
          :bool="autoCheck"
          :on-change="(value) => onSelectChange('autoCheck', value)"
        />
        <bool
          data-pref-key="hideQuickInsertHint"
          :description="t('preferences.editor.misc.hideQuickInsertHint')"
          :bool="hideQuickInsertHint"
          :on-change="(value) => onSelectChange('hideQuickInsertHint', value)"
        />
        <bool
          data-pref-key="hideLinkPopup"
          :description="t('preferences.editor.misc.hideLinkPopup')"
          :bool="hideLinkPopup"
          :on-change="(value) => onSelectChange('hideLinkPopup', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.editor.codeAndSource.title') }}
        </h6>
      </template>
      <template #children>
        <range
          data-pref-key="codeFontSize"
          :description="t('preferences.editor.codeBlock.fontSize')"
          :value="codeFontSize"
          :min="12"
          :max="28"
          unit="px"
          :step="1"
          :on-change="(value) => onSelectChange('codeFontSize', value)"
        />
        <font-text-box
          data-pref-key="codeFontFamily"
          :description="t('preferences.editor.codeBlock.fontFamily')"
          :only-monospace="true"
          :value="codeFontFamily"
          :on-change="(value) => onSelectChange('codeFontFamily', value)"
        />
        <bool
          data-pref-key="codeBlockLineNumbers"
          :description="t('preferences.editor.codeBlock.showLineNumbers')"
          :bool="codeBlockLineNumbers"
          :on-change="(value) => onSelectChange('codeBlockLineNumbers', value)"
        />
        <bool
          data-pref-key="sourceCodeLineNumbers"
          :description="t('preferences.editor.misc.sourceCodeLineNumbers')"
          :bool="sourceCodeLineNumbers"
          :on-change="(value) => onSelectChange('sourceCodeLineNumbers', value)"
        />
        <bool
          data-pref-key="wrapCodeBlocks"
          :description="t('preferences.editor.misc.wrapCodeBlocks')"
          :bool="wrapCodeBlocks"
          :on-change="(value) => onSelectChange('wrapCodeBlocks', value)"
        />
        <bool
          data-pref-key="trimUnnecessaryCodeBlockEmptyLines"
          :description="t('preferences.editor.codeBlock.removeEmptyLines')"
          :bool="trimUnnecessaryCodeBlockEmptyLines"
          :on-change="(value) => onSelectChange('trimUnnecessaryCodeBlockEmptyLines', value)"
        />
      </template>
    </compound>

    <compound>
      <template #head>
        <h6 class="title">
          {{ t('preferences.editor.fileRepresentation.title') }}
        </h6>
      </template>
      <template #children>
        <cur-select
          data-pref-key="tabSize"
          :description="t('preferences.editor.fileRepresentation.tabWidth')"
          :value="tabSize"
          :options="tabSizeOptions"
          :on-change="(value) => onSelectChange('tabSize', value)"
        />
        <cur-select
          data-pref-key="defaultEncoding"
          :description="t('preferences.editor.fileRepresentation.defaultEncoding')"
          :value="defaultEncoding"
          :options="defaultEncodingOptions"
          :on-change="(value) => onSelectChange('defaultEncoding', value)"
        />
        <bool
          data-pref-key="autoGuessEncoding"
          :description="t('preferences.editor.fileRepresentation.autoDetectEncoding')"
          :bool="autoGuessEncoding"
          :on-change="(value) => onSelectChange('autoGuessEncoding', value)"
        />
        <cur-select
          data-pref-key="endOfLine"
          :description="t('preferences.editor.fileRepresentation.lineSeparator')"
          :value="endOfLine"
          :options="getEndOfLineOptions()"
          :on-change="(value) => onSelectChange('endOfLine', value)"
        />
        <bool
          data-pref-key="autoNormalizeLineEndings"
          :description="t('preferences.editor.misc.autoNormalizeLineEndings')"
          :bool="autoNormalizeLineEndings"
          :on-change="(value) => onSelectChange('autoNormalizeLineEndings', value)"
        />
        <cur-select
          data-pref-key="trimTrailingNewline"
          :description="t('preferences.editor.fileRepresentation.trailingNewlines.title')"
          :value="trimTrailingNewline"
          :options="getTrimTrailingNewlineOptions()"
          :on-change="(value) => onSelectChange('trimTrailingNewline', value)"
        />
      </template>
    </compound>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { usePreferencesStore } from '@/store/preferences'
import type { PreferencesState } from '@/store/preferences'
import Compound from '../common/compound/index.vue'
import FontTextBox from '../common/fontTextBox/index.vue'
import Range from '../common/range/index.vue'
import CurSelect from '../common/select/index.vue'
import Bool from '../common/bool/index.vue'
import TextBox from '../common/textBox/index.vue'
import {
  tabSizeOptions,
  getEndOfLineOptions,
  getTextDirectionOptions,
  getTrimTrailingNewlineOptions,
  getDefaultEncodingOptions
} from './config'

const { t } = useI18n()
const router = useRouter()
const preferenceStore = usePreferencesStore()

const defaultEncodingOptions = getDefaultEncodingOptions()

const {
  autoPairBracket,
  autoPairMarkdownSyntax,
  autoPairQuote,
  tabSize,
  endOfLine,
  textDirection,
  codeFontSize,
  codeFontFamily,
  codeBlockLineNumbers,
  trimUnnecessaryCodeBlockEmptyLines,
  hideQuickInsertHint,
  hideLinkPopup,
  autoCheck,
  sourceCodeLineNumbers,
  autoNormalizeLineEndings,
  wrapCodeBlocks,
  editorLineWidth,
  centerTables,
  defaultEncoding,
  autoGuessEncoding,
  trimTrailingNewline
} = storeToRefs(preferenceStore)

const onSelectChange = (type: keyof PreferencesState, value: unknown): void => {
  preferenceStore.SET_SINGLE_PREFERENCE({ type, value })
}

const openThemeSettings = (): void => {
  router.push({ path: '/preference/theme' }).catch(() => {})
}
</script>

<style scoped>
.pref-editor .typography-note-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.pref-editor .typography-note-row .notes {
  margin: 0;
}
</style>
