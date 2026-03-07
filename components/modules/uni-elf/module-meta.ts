export const UNI_ELF_FUNCTION_TO_MODULE: Record<string, string> = {
  'mol-gen': '1.1',
  'doe-mod': '1.2',
  redox: '1.3',
  'elec-sim': '1.4',
  'mol-prop': '2.1',
  'form-prop': '2.2',
  qsar: '2.3',
}

export const UNI_ELF_MODULE_LABELS: Record<string, string> = {
  '1.1': 'Group1.1 · 分子生成',
  '1.2': 'Group1.2 · DoE 模块',
  '1.3': 'Group1.3 · 分子氧化还原性质计算',
  '1.4': 'Group1.4 · 电解液物性模拟',
  '2.1': 'Group2.1 · 分子物性预测',
  '2.2': 'Group2.2 · 配方性质预测',
  '2.3': 'Group2.3 · UniELF-QSAR',
}

export const UNI_ELF_TASK_TYPE_LABELS: Record<string, string> = {
  '1.1': 'Molecular Generation',
  '1.2': 'DoE Module',
  '1.3': 'Molecular Redox',
  '1.4': 'Electrolyte Simulation',
  '2.1': 'Molecular Property',
  '2.2': 'Formulation Property',
  '2.3': 'UniELF-QSAR',
}

export function getUniElfModuleLabel(moduleId?: string): string {
  if (!moduleId) return 'Uni-ELF Task'
  return UNI_ELF_MODULE_LABELS[moduleId] ?? `Uni-ELF ${moduleId}`
}

export function getUniElfTaskType(moduleId?: string, fallback?: string): string {
  if (!moduleId) return fallback ?? 'Uni-ELF'
  return UNI_ELF_TASK_TYPE_LABELS[moduleId] ?? fallback ?? `Uni-ELF ${moduleId}`
}
