'use client'

import React, { Suspense, useMemo } from 'react'
import { useTranslations } from 'next-intl'

import { ModuleShell } from '@/components/modules/module-shell'
import { ModuleMonitor } from '@/components/modules/module-monitor'
import { ModuleStudio } from '@/components/modules/module-studio'
import { ModuleAssets } from '@/components/modules/module-assets'
import { ModuleAssetDetails } from '@/components/modules/module-asset-details'
import { getModuleDefinition } from '@/components/modules/module-registry'
import type { ModuleId } from '@/lib/tasks/types'

const TAB_KEY_MAP: Record<string, Record<string, string>> = {
  'uni-elf': { 'group-1': 'uniElf.tab.group1', 'group-2': 'uniElf.tab.group2', 'database': 'uniElf.tab.database' },
  'eta': { 'group-1': 'eta.tab.group1', 'group-2': 'eta.tab.group2', 'group-3': 'eta.tab.group3', 'database': 'eta.tab.database' },
  'uni-aims': { 'group-1': 'uniAims.tab.group1', 'database': 'uniAims.tab.database' },
}

const DESC_KEY_MAP: Record<string, string> = {
  'uni-elf': 'uniElf.desc',
  'eta': 'eta.desc',
  'uni-aims': 'uniAims.desc',
}

const CAT_KEY_MAP: Record<string, Record<string, { titleKey: string; descKey: string }>> = {
  'uni-elf': {
    'electrolyte-calc': { titleKey: 'uniElf.cat.electrolyteCalc', descKey: 'uniElf.cat.electrolyteCalcDesc' },
    'uni-elf-model': { titleKey: 'uniElf.cat.uniElfModel', descKey: 'uniElf.cat.uniElfModelDesc' },
  },
  'eta': {
    'exp-data-analysis': { titleKey: 'eta.cat.expData', descKey: 'eta.cat.expDataDesc' },
    'p2d-eis-simulation': { titleKey: 'eta.cat.p2dEis', descKey: 'eta.cat.p2dEisDesc' },
    'cell-lifetime-prediction': { titleKey: 'eta.cat.cellLife', descKey: 'eta.cat.cellLifeDesc' },
  },
  'uni-aims': {
    'em-image-analysis': { titleKey: 'uniAims.cat.emImage', descKey: 'uniAims.cat.emImageDesc' },
  },
}

const ITEM_KEY_MAP: Record<string, Record<string, { nameKey: string; descKey: string }>> = {
  'uni-elf': {
    'mol-gen': { nameKey: 'uniElf.item.molGen', descKey: 'uniElf.item.molGenDesc' },
    'doe-mod': { nameKey: 'uniElf.item.doeMod', descKey: 'uniElf.item.doeModDesc' },
    'redox': { nameKey: 'uniElf.item.redox', descKey: 'uniElf.item.redoxDesc' },
    'elec-sim': { nameKey: 'uniElf.item.elecSim', descKey: 'uniElf.item.elecSimDesc' },
    'mol-prop': { nameKey: 'uniElf.item.molProp', descKey: 'uniElf.item.molPropDesc' },
    'form-prop': { nameKey: 'uniElf.item.formProp', descKey: 'uniElf.item.formPropDesc' },
    'qsar': { nameKey: 'uniElf.item.qsar', descKey: 'uniElf.item.qsarDesc' },
  },
  'eta': {
    'cycle': { nameKey: 'eta.item.cycle', descKey: 'eta.item.cycleDesc' },
    'steady': { nameKey: 'eta.item.steady', descKey: 'eta.item.steadyDesc' },
    'transient': { nameKey: 'eta.item.transient', descKey: 'eta.item.transientDesc' },
    'quasi': { nameKey: 'eta.item.quasi', descKey: 'eta.item.quasiDesc' },
    'p2d-eis-sim': { nameKey: 'eta.item.p2dEisSim', descKey: 'eta.item.p2dEisSimDesc' },
    'cell-life-infer': { nameKey: 'eta.item.cellLifeInfer', descKey: 'eta.item.cellLifeInferDesc' },
    'cell-life-train': { nameKey: 'eta.item.cellLifeTrain', descKey: 'eta.item.cellLifeTrainDesc' },
  },
  'uni-aims': {
    'image-analysis': { nameKey: 'uniAims.item.imageAnalysis', descKey: 'uniAims.item.imageAnalysisDesc' },
  },
}

export function ModuleAppPage({ moduleId }: { moduleId: ModuleId }) {
  const t = useTranslations('moduleReg')
  const tm = useTranslations('moduleMonitor')
  const moduleDef = getModuleDefinition(moduleId)

  const config = useMemo(() => ({
    ...moduleDef.config,
    description: DESC_KEY_MAP[moduleId] ? t(DESC_KEY_MAP[moduleId]) : moduleDef.config.description,
  }), [moduleDef.config, moduleId, t])

  const tabs = useMemo(() =>
    moduleDef.tabs.map((tab) => ({
      ...tab,
      label: TAB_KEY_MAP[moduleId]?.[tab.id] ? t(TAB_KEY_MAP[moduleId][tab.id]) : tab.label,
    })),
  [moduleDef.tabs, moduleId, t])

  const categories = useMemo(() =>
    moduleDef.categories.map((cat) => ({
      ...cat,
      title: CAT_KEY_MAP[moduleId]?.[cat.id]?.titleKey ? t(CAT_KEY_MAP[moduleId][cat.id].titleKey) : cat.title,
      description: CAT_KEY_MAP[moduleId]?.[cat.id]?.descKey ? t(CAT_KEY_MAP[moduleId][cat.id].descKey) : cat.description,
      items: cat.items.map((item) => ({
        ...item,
        name: ITEM_KEY_MAP[moduleId]?.[item.id]?.nameKey ? t(ITEM_KEY_MAP[moduleId][item.id].nameKey) : item.name,
        description: ITEM_KEY_MAP[moduleId]?.[item.id]?.descKey ? t(ITEM_KEY_MAP[moduleId][item.id].descKey) : item.description,
      })),
    })),
  [moduleDef.categories, moduleId, t])

  return (
    <ModuleShell
      config={config}
      tabs={tabs}
      renderMonitor={({ navigate, onViewTask }) => (
        <Suspense fallback={<div className="flex items-center justify-center h-full">{tm('loading')}</div>}>
          <ModuleMonitor moduleId={moduleId} navigate={navigate} onViewTask={onViewTask} />
        </Suspense>
      )}
      renderStudio={({ navigate, activeGroupId }) => (
        <ModuleStudio navigate={navigate} categories={categories} activeGroupId={activeGroupId} />
      )}
      renderAssets={({ onViewAsset }) => <ModuleAssets onViewAsset={onViewAsset} />}
      renderAssetDetails={({ assetId }) => <ModuleAssetDetails assetId={assetId} />}
    />
  )
}
