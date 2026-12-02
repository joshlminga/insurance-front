import { EROUTES } from '@/utils/enums'
import { Navigate } from 'react-router-dom'

/**
 * Old /claims/new URL. Search and register now live at /claims/register.
 */
export function ClaimsNewPage() {
  return <Navigate to={EROUTES.CLAIMS_REGISTER} replace />
}
