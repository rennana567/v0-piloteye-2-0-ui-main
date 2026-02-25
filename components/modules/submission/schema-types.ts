
// This is the configuration model for the Module Universal Submission Framework.
// It defines how to render the dynamic form and how to link with the global context.

export type FieldType = 'text' | 'number' | 'boolean' | 'select' | 'file' | 'group'

// Base interface for all fields
export interface BaseField {
    id: string
    label: string
    description?: string
    required?: boolean
    hidden?: boolean // Can be used for conditional visibility
}

// Specialized field for file inputs
export interface FileField extends BaseField {
    type: 'file'
    accept?: string[] // e.g. ['.pdb', '.cif']
    contextKey?: string // If present, looks for this type of file in the mounted context (e.g. 'structure', 'trajectory')
    allowMultiple?: boolean
}

// Specialized field for select inputs
export interface SelectField extends BaseField {
    type: 'select'
    options: { value: string; label: string }[]
    defaultValue?: string
}

// Specialized field for number inputs
export interface NumberField extends BaseField {
    type: 'number'
    min?: number
    max?: number
    step?: number
    defaultValue?: number
    unit?: string // e.g. 'K', 'ns'
}

// Specialized field for text inputs
export interface TextField extends BaseField {
    type: 'text'
    placeholder?: string
    defaultValue?: string
}

// Specialized field for boolean inputs (toggles)
export interface BooleanField extends BaseField {
    type: 'boolean'
    defaultValue?: boolean
}

// Group field to organize parameters (collapsible sections)
export interface GroupField extends BaseField {
    type: 'group'
    children: SubmissionField[]
    defaultOpen?: boolean
}

// Union of all possible fields
export type SubmissionField =
    | FileField
    | SelectField
    | NumberField
    | TextField
    | BooleanField
    | GroupField

// The complete schema defining a submission page
export interface SubmissionSchema {
    title: string
    description: string
    contextType?: 'project' | 'dataset' | 'none' // What kind of context can be mounted
    fields: SubmissionField[]
}

// Mock context type for simulation
export interface AppContext {
    id: string
    name: string
    type: 'project' | 'dataset'
    files: {
        id: string
        name: string
        type: string // e.g. 'structure', 'trajectory'
        size: string
        url: string
    }[]
}
