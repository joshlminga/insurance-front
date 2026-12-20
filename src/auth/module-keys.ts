/** RBAC module keys from the API catalog - use instead of string literals */
export const MODULES = {
  // Quotations
  QUOTATION_MOTOR: 'quotation-motor',
  QUOTATION_MOTOR_ALTERNATIVE: 'quotation-motor-alternative',
  QUOTATION_MARINE: 'quotation-marine',
  QUOTATION_TRAVEL: 'quotation-travel',

  // Finance screens (API catalog — not the old phantom finance-module key)
  FINANCE_PARAMETER: 'finance-parameter',
  FINANCE_SETTINGS: 'finance-settings',
  INVOICE: 'invoice',

  // Admin claims. Must match the API RBAC module key.
  CLAIMS: 'claims',

  // Purchases
  PURCHASE_MOTOR: 'purchase-motor',
  PURCHASE_MOTOR_ALTERNATIVE_KYC: 'purchase-motor-alternative-kyc',

  // Organization
  ORGANIZATION: 'organization',
  ORGANIZATION_LOCATION: 'organization-location',
  ORGANIZATION_LOCATION_USER: 'organization-location-user',

  // Products + motor taxonomy screens
  PRODUCT_MOTOR: 'product-motor',
  MOTOR_COVER_TYPE: 'motor-cover-type',
  MOTOR_COVER_COVERING: 'motor-cover-covering',
  MOTOR_VEHICLE_CLASS: 'motor-vehicle-class',
  MOTOR_VEHICLE_USE: 'motor-vehicle-use',
  MOTOR_ADDON_BENEFIT: 'motor-addon-benefit',
  MOTOR_DETAIL_BENEFIT: 'motor-detail-benefit',

  // Users & access control
  USER: 'user',
  ROLE: 'role',
  RBAC: 'rbac',
  SETTINGS_RBAC: 'settings-rbac',

  // Policies
  POLICY: 'policy',

  // Account / finance (when wired to real API pages)
  ACCOUNT: 'account',

  // Prepaid credit & finance control
  FINANCE_CONTROL: 'finance-control',

  // Motor reports / dashboard
  REPORT_MOTOR_DASHBOARD: 'report-motor-dashboard',
  REPORT_MOTOR_QUOTATION: 'report-motor-quotation',
  REPORT_MOTOR_INVOICE: 'report-motor-invoice',
  REPORT_MOTOR_RECEIPT: 'report-motor-receipt',
  REPORT_MOTOR_COVER: 'report-motor-cover',

  // Organization-scoped admin reports
  REPORT_CUSTOMER: 'report-customer',
  REPORT_ORG_MOTOR_VEHICLE: 'report-org-motor-vehicle',
  REPORT_ORG_MOTOR_QUOTATION: 'report-org-motor-quotation',
  REPORT_ORG_MOTOR_CERTIFICATE: 'report-org-motor-certificate',
  REPORT_ORG_TRAVEL_QUOTATION: 'report-org-travel-quotation',

  // DMVIC / motor certificates
  DMVIC_CERTIFICATE: 'dmvic-certificate',
  DMVIC_STOCK: 'dmvic-stock',

  // ATU multi-currency
  ATU_MULTICURRENCY_CURRENCY: 'atu-multicurrency-currency',
  ATU_MULTICURRENCY_LOG: 'atu-multicurrency-log',
  ATU_MULTICURRENCY_SETTINGS: 'atu-multicurrency-settings',
} as const

export type ModuleKey = (typeof MODULES)[keyof typeof MODULES]

/** Standard + alternative keys that unlock the same motor quotation UI */
export const QUOTATION_MOTOR_MODULES = [
  MODULES.QUOTATION_MOTOR,
  MODULES.QUOTATION_MOTOR_ALTERNATIVE,
] as const

/** Standard + alternative keys that unlock motor purchase / policies UI */
export const PURCHASE_MOTOR_MODULES = [
  MODULES.PURCHASE_MOTOR,
  MODULES.PURCHASE_MOTOR_ALTERNATIVE_KYC,
] as const
