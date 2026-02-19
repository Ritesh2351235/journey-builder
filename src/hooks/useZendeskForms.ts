import { useState, useCallback } from 'react'
import type { ZendeskFormField } from '@/types/journey'

/**
 * Zendesk ticket form type from the API
 */
interface ZendeskForm {
  id: string
  name: string
  display_name: string
  field_ids?: string[]
}

// Mock data for development (no ZAF SDK available)
const MOCK_FORMS: ZendeskForm[] = [
  { id: 'form-1', name: 'General Inquiry', display_name: 'General Inquiry' },
  { id: 'form-2', name: 'Employee Onboarding', display_name: 'Employee Onboarding' },
  { id: 'form-3', name: 'IT Support Request', display_name: 'IT Support Request' },
  { id: 'form-4', name: 'Partner Application', display_name: 'Partner Application' },
  { id: 'form-5', name: 'Feedback & Complaints', display_name: 'Feedback & Complaints' },
]

const MOCK_FIELDS: Record<string, ZendeskFormField[]> = {
  'form-1': [
    { id: 'f1', type: 'text', title: 'Full Name', required: true },
    { id: 'f2', type: 'text', title: 'Email Address', required: true },
    { id: 'f3', type: 'tagger', title: 'Category', options: [{ name: 'Sales', value: 'sales' }, { name: 'Support', value: 'support' }, { name: 'Billing', value: 'billing' }] },
    { id: 'f4', type: 'textarea', title: 'Description', description: 'Please describe your inquiry' },
  ],
  'form-2': [
    { id: 'f5', type: 'text', title: 'First Name', required: true },
    { id: 'f6', type: 'text', title: 'Last Name', required: true },
    { id: 'f7', type: 'text', title: 'Employee ID' },
    { id: 'f8', type: 'tagger', title: 'Department', options: [{ name: 'Engineering', value: 'engineering' }, { name: 'Marketing', value: 'marketing' }, { name: 'Sales', value: 'sales' }, { name: 'HR', value: 'hr' }] },
    { id: 'f9', type: 'date', title: 'Start Date', required: true },
  ],
  'form-3': [
    { id: 'f10', type: 'text', title: 'Device Name', required: true },
    { id: 'f11', type: 'tagger', title: 'Issue Type', options: [{ name: 'Hardware', value: 'hardware' }, { name: 'Software', value: 'software' }, { name: 'Network', value: 'network' }, { name: 'Access', value: 'access' }] },
    { id: 'f12', type: 'tagger', title: 'Priority', options: [{ name: 'Low', value: 'low' }, { name: 'Normal', value: 'normal' }, { name: 'High', value: 'high' }, { name: 'Urgent', value: 'urgent' }] },
    { id: 'f13', type: 'textarea', title: 'Issue Description', required: true },
  ],
  'form-4': [
    { id: 'f14', type: 'text', title: 'Company Name', required: true },
    { id: 'f15', type: 'text', title: 'Contact Person', required: true },
    { id: 'f16', type: 'text', title: 'Business Email', required: true },
    { id: 'f17', type: 'tagger', title: 'Partnership Type', options: [{ name: 'Reseller', value: 'reseller' }, { name: 'Referral', value: 'referral' }, { name: 'Technology', value: 'technology' }] },
    { id: 'f18', type: 'textarea', title: 'Additional Details' },
  ],
  'form-5': [
    { id: 'f19', type: 'tagger', title: 'Feedback Type', options: [{ name: 'Suggestion', value: 'suggestion' }, { name: 'Complaint', value: 'complaint' }, { name: 'Praise', value: 'praise' }], required: true },
    { id: 'f20', type: 'textarea', title: 'Your Feedback', required: true },
    { id: 'f21', type: 'text', title: 'Contact Email' },
  ],
}

interface UseZendeskFormsResult {
  forms: ZendeskForm[]
  loadingForms: boolean
  fetchForms: () => Promise<void>
  fetchFormFields: (formId: string) => Promise<{ fields: ZendeskFormField[]; formName: string }>
  isZendesk: boolean
}

/**
 * Hook for fetching Zendesk ticket forms and fields.
 * Uses ZAF SDK `client.request()` when in Zendesk, falls back to mock data in dev.
 */
export function useZendeskForms(): UseZendeskFormsResult {
  const [forms, setForms] = useState<ZendeskForm[]>([])
  const [loadingForms, setLoadingForms] = useState(false)

  const isZendesk = typeof window !== 'undefined' && !!window.ZAFClient

  // Get or create a ZAF client reference
  const getZafClient = useCallback(() => {
    if (!window.ZAFClient) return null
    // ZAFClient.init() is idempotent for the same frame
    return window.ZAFClient.init()
  }, [])

  const fetchForms = useCallback(async () => {
    setLoadingForms(true)
    try {
      if (isZendesk) {
        const client = getZafClient()
        if (client) {
          const response = await client.request({ url: '/api/v2/ticket_forms.json' })
          const zendeskForms = (response.ticket_forms || []).map((f: any) => ({
            id: f.id.toString(),
            name: f.name,
            display_name: f.display_name || f.name,
            field_ids: (f.ticket_field_ids || []).map((id: number) => id.toString()),
          }))
          setForms(zendeskForms)
          return
        }
      }

      // Dev fallback: use mock data
      await new Promise(r => setTimeout(r, 300))
      setForms(MOCK_FORMS)
    } catch (err) {
      console.warn('Failed to fetch Zendesk forms, using mocks:', err)
      setForms(MOCK_FORMS)
    } finally {
      setLoadingForms(false)
    }
  }, [isZendesk, getZafClient])

  const fetchFormFields = useCallback(async (formId: string): Promise<{ fields: ZendeskFormField[]; formName: string }> => {
    try {
      if (isZendesk) {
        const client = getZafClient()
        if (client) {
          // First get the form to find field IDs
          const formResponse = await client.request({ url: `/api/v2/ticket_forms/${formId}.json` })
          const form = formResponse.ticket_form
          const fieldIds = form.ticket_field_ids || []

          // Batch fetch all fields
          const fieldsResponse = await client.request({ url: '/api/v2/ticket_fields.json' })
          const allFields = fieldsResponse.ticket_fields || []

          // Filter and map to our format
          const fields: ZendeskFormField[] = fieldIds
            .map((fid: number) => allFields.find((f: any) => f.id === fid))
            .filter(Boolean)
            .map((f: any) => ({
              id: f.id.toString(),
              type: f.type,
              title: f.title,
              description: f.description || undefined,
              required: f.required_in_portal || f.required || false,
              options: f.custom_field_options?.map((o: any) => ({
                name: o.name,
                value: o.value,
              })),
            }))

          return {
            fields,
            formName: form.display_name || form.name,
          }
        }
      }

      // Dev fallback: use mock data
      await new Promise(r => setTimeout(r, 500))
      const form = MOCK_FORMS.find(f => f.id === formId)
      return {
        fields: MOCK_FIELDS[formId] || [],
        formName: form?.display_name || form?.name || 'Unknown Form',
      }
    } catch (err) {
      console.warn('Failed to fetch form fields, using mocks:', err)
      const form = MOCK_FORMS.find(f => f.id === formId)
      return {
        fields: MOCK_FIELDS[formId] || [],
        formName: form?.display_name || form?.name || 'Unknown Form',
      }
    }
  }, [isZendesk, getZafClient])

  return {
    forms,
    loadingForms,
    fetchForms,
    fetchFormFields,
    isZendesk,
  }
}
