export interface UniElfProjectItem {
  project_id: number
  project_name: string
}

export interface UniElfTaskUploadFile {
  input_field: string
  filename: string
  content_base64: string
}

export interface UniElfModuleMeta {
  module_id: string
  name: string
  description: string
  group_id: string
  group_name: string
}

export interface UniElfTaskSubmitPayload {
  module_id: string
  project_id: number
  input: Record<string, unknown>
  files?: UniElfTaskUploadFile[]
}
