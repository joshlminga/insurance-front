// form-schema.ts
import {
  ACCEPTED_FILE_TYPES,
  ACCEPTED_IMAGE_TYPES,
  KRA_PIN_REGEX,
  MAX_KYC_FILE_BYTES,
  PRODUCT_TYPE_VALUES,
} from "@/utils/constatnts"
import { isShortMotorCover, maxCoverEndDate } from "@/utils/helpers"
import { z } from "zod"

/** Admin short-cover reasons on motor invoice (matches App\Enums\Ace\MotorIssueReason). */
export const MOTOR_ISSUE_REASON_VALUES = [
  "valuation_not_completed",
  "payment_in_installments",
  "no_logbook",
  "not_the_owner",
  "other",
] as const

export type MotorIssueReasonValue = (typeof MOTOR_ISSUE_REASON_VALUES)[number]

export const MOTOR_ISSUE_REASON_OPTIONS: { value: MotorIssueReasonValue; label: string }[] = [
  { value: "valuation_not_completed", label: "Valuation (not completed/done)" },
  { value: "payment_in_installments", label: "Payment in Installments" },
  { value: "no_logbook", label: "No Logbook" },
  { value: "not_the_owner", label: "Not the Owner" },
  { value: "other", label: "Other reasons" },
]

/** Shared KRA PIN rule used by motor / legacy KYC schemas. */
const KraPinSchema = z
  .string()
  .min(1, "KRA PIN is required")
  .regex(KRA_PIN_REGEX, "KRA PIN must be a letter, 9 digits, then a letter (e.g. A020828302W)")

/** MIME + 10MB size checks for a required KYC file. */
const requiredKycFile = (requiredMessage: string) =>
  z
    .any()
    .refine((file) => file instanceof File, requiredMessage)
    .refine(
      (file) => file instanceof File && ACCEPTED_FILE_TYPES.includes(file.type),
      "Only .jpg, .jpeg, .png and .pdf formats are supported."
    )
    .refine(
      (file) => !(file instanceof File) || file.size <= MAX_KYC_FILE_BYTES,
      "Each file must be 10MB or smaller."
    )

export const CustomerDetailsSchema = z.object({
  first_name: z
    .string()
    .min(2, "First name is required")
    .max(50),
  last_name: z
    .string()
    .min(2, "Last name is required")
    .max(50),
  email: z
    .string()
    .email("Invalid email address")
    .min(5)
    .max(32)
    .optional(),
  phone: z
    .string()
    .min(7, "Invalid phone number")
    .optional()
    .or(z.literal("")),
  country: z
    .string()
    .min(1, "Select a country")
    .optional()
    .or(z.literal("")),
})

export const OTPVerificationSchema = z.object({
  token: z.string().length(4, "OTP must be exactly 4 digits"),
  token_type: z.string().optional(),
  token_name: z.string().optional(),
})

export const ResendOtpPayloadSchema = z.object({
  type: z.string().min(1),
  id: z.number(),
  token_type: z.string().min(1),
  token_name: z.string().min(1),
})

export const VehicleDetailsSchema = z.object({
  user_id: z.union([z.string(), z.number()]).or(z.literal("")),
  registration_number: z.string().optional().or(z.literal("")),
  vehicle_registration_number: z.string().optional().or(z.literal("")),
  vehicle_model: z.string().optional().or(z.literal("")),
  vehicle_make: z.string().optional().or(z.literal("")),
  yom: z.string().optional().or(z.literal("")),
  insurance_type: z.string().optional().or(z.literal("")),

  covertype_id: z.string().min(1, "Cover Type is required"),
  covering_id: z.string().min(1, "Covering is required"),
  vehicle_make_id: z.string().optional().or(z.literal("")),
  vehicle_model_id: z.string().optional().or(z.literal("")),
  used_for_id: z.string().min(1, "Vehicle use is required"),
  bodytype_id: z.string().optional().or(z.literal("")),
  country_id: z.string().optional().or(z.literal("")),
  year: z.string().optional().or(z.literal("")),

  ownership: z.string().min(1, "Ownarship is required"),
  vehicle_value: z.string().optional().or(z.literal("")),
  number_of_passengers: z.string().optional().or(z.literal("")),
  tonnage: z.string().optional().or(z.literal("")),

  vehicle_class_id: z.string().optional().or(z.literal("")),
  valued_by_professional: z.boolean().optional()
})
  .superRefine((data, ctx) => {
    const currentYear = new Date().getFullYear()
    const comprehensiveCoverTypeId = "1384"
    const defaultMinYear = currentYear - 50

    if (String(data.covertype_id ?? "").trim().length === 0) return
    if (!String(data.year ?? "").trim()) return

    const isComprehensive = String(data.covertype_id) === comprehensiveCoverTypeId
    const minYear = isComprehensive ? currentYear - 15 : defaultMinYear

    const year = Number(data.year)
    if (!Number.isFinite(year)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["year"],
        message: `Accepted from ${minYear}`,
      })
      return
    }

    if (year < minYear || year > currentYear) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["year"],
        message: `Accepted from ${minYear}`,
      })
    }
  })

export const AddVehicleSchema = z.object({
  registration_number: z.string().min(1, "Registration number is required"),
  make: z.string().min(1, "Make is required"),
  model: z.string().min(1, "Model is required"),
  manufacture_year: z.string().min(1, "Year of manufacture is required"),
  body_type: z.string().min(1, "Body type is required"),
  // Optional - blank is fine; API stores null
  color: z.string().optional().or(z.literal("")),
  number_of_passengers: z.string().optional().or(z.literal("")),
  tonnage: z.string().min(1, "Tonnage is required"),
  engine_number: z.string().optional().or(z.literal("")),
  cubic_capacity: z.string().optional().or(z.literal("")),
  chassis_number: z.string().min(1, "Chassis number is required"),
})

/** Same fields as add-vehicle, but tonnage is optional (Private class does not need it). */
export const CompleteVehicleSchema = AddVehicleSchema.extend({
  tonnage: z.string().optional().or(z.literal("")),
})

/**
 * Dialog schema: PSV/Commercial always require passengers + tonnage.
 * Create always requires tonnage (API). Private update keeps both optional.
 */
export function buildVehicleDialogSchema(options: {
  isUpdate: boolean
  requiresPassengersAndTonnage: boolean
}) {
  const { isUpdate, requiresPassengersAndTonnage } = options
  const requireTonnage = requiresPassengersAndTonnage || !isUpdate

  return AddVehicleSchema.extend({
    number_of_passengers: requiresPassengersAndTonnage
      ? z.string().min(1, "Number of passengers is required")
      : z.string().optional().or(z.literal("")),
    tonnage: requireTonnage
      ? z.string().min(1, "Tonnage is required")
      : z.string().optional().or(z.literal("")),
  })
}
export const AdminMotorQuotationSchema = CustomerDetailsSchema
  .omit({ country: true, first_name: true, last_name: true })
  .merge(VehicleDetailsSchema)
  // Zod 4: cannot .extend() after merge with a schema that has .superRefine()
  .safeExtend({
    full_name: z.string().max(100).optional().or(z.literal("")),
    email: z
      .string()
      .email("Invalid email address")
      .max(32)
      .optional()
      .or(z.literal("")),
    country_id: z.string().optional().or(z.literal("")),
    processed_by_organization_id: z.string().min(1, "Your agency is required"),
    agency_id: z.string().optional().or(z.literal("")),
    referral_id: z.string().optional().or(z.literal("")),
    /** When customer is not found: checked = create account (is_guest false on submit). */
    create_customer_account: z.boolean().optional(),
  })

export const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
})
export const ForgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

export const ResetPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    password_confirmation: z.string(),
    old_password: z.string().optional(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match",
    path: ["password_confirmation"],
  });

export const SignUpSchema = z
  .object({
    first_name: z.string().min(2, "First name is required").max(50),
    last_name: z.string().min(2, "Last name is required").max(50),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirm_password: z.string().min(6, "Confirm password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  })

export const UpdateProfileSchema = z.object({
  first_name: z.string().min(2, "First name is required").max(50),
  last_name: z.string().min(2, "Last name is required").max(50),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits").regex(/^(?:\+?\d{1,3})?[ -]?\d{6,14}$/, "Invalid phone number format"),
})

export const UpdatePasswordSchema = z.object({
  current_password: z.string().min(1, "Current password is required"),
  new_password: z.string().min(6, "New password must be at least 6 characters"),
  confirm_password: z.string().min(6, "Confirm password must be at least 6 characters"),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords do not match",
  path: ["confirm_password"],
})

export const AccountGeneralSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(/^(?:\+?\d{1,3})?[ -]?\d{6,14}$/, "Invalid phone number format")
    .or(z.literal("")),
})

export const AccountAvatarSchema = z.object({
  profile_picture: z
    .any()
    .refine((file) => file instanceof File, "Select a profile picture")
    .refine(
      (file) => file instanceof File && ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Profile picture must be jpeg, png, jpg, or webp"
    ),
})

export const KycSchema = z.object({
  nationality_id: z.string().min(1, "Select Nationality"),
  id_type: z.string().min(1, "Slect ID Type"),
  id_number: z.string().min(1, "Passport/ID No number is required"),
  tax_pin: KraPinSchema,
  color: z.string().min(1, "Car color is required"),
  chassis_number: z.string().min(1, "Vehicle chassis number is required"),
  engine_cc: z.string().min(1, "Vehicle engine capacity is required").max(5, "Engine capacity must be less than 99999 cc"),
  engine_number: z.string().min(1, "Engine number is required"),
  total_seats: z.string().min(1, "Number of seats is required").max(2, "Total seats must be less than 100"),
  tonage_capacity: z.string().min(1, "Vehicle tonage capacity is required").max(5, "Tonnage capacity must be less than 99999 Tones"),
  logbook: requiredKycFile("Attach a logbook"),
  tax_certificate: requiredKycFile("Attach a tax certificate"),
  id_document: requiredKycFile("Attach ID/Passport"),
})

const OptionalKycFileSchema = z
  .any()
  .optional()
  .refine(
    (file) => !file || file instanceof File,
    "Attach a valid file"
  )
  .refine(
    (file) => !file || ACCEPTED_FILE_TYPES.includes(file?.type),
    "Only .jpg, .jpeg, .png and .pdf formats are supported."
  )
  .refine(
    (file) => !file || !(file instanceof File) || file.size <= MAX_KYC_FILE_BYTES,
    "Each file must be 10MB or smaller."
  )

export const MotorKycSchema = z.object({
  nationality_id: z.string().optional(),
  id_type: z.string().optional(),
  id_number: z.string().optional(),
  date_of_birth: z.string().optional(),
  occupation: z.string().optional(),
  company_name: z.string().optional(),
  incorporated_in: z.string().optional(),
  industry_category: z.string().optional(),
  coi_number: z.string().optional(),
  // Backend requires a valid KRA PIN on every KYC submit
  tax_pin: KraPinSchema,
  policy_holder: z.string().optional(),
  logbook: OptionalKycFileSchema,
  tax_certificate: OptionalKycFileSchema,
  id_document: OptionalKycFileSchema,
  coi_certificate: OptionalKycFileSchema,
})

export const InvoicePaymentSchema = z.object({
  name: z.string().min(1, "Customer Name is required"),
  email: z.email().min(1, "Email is required"),
  payment_plan: z.string().optional(),
  phone: z.string().min(1, "Phone number is required"),
  covering: z.string().optional(),
  provider: z.string().optional(),
  cover_start_date: z
    .string()
    .min(1, "Cover Start Date is required")
    .refine(
      (date) => date >= new Date().toISOString().split("T")[0],
      "Cover start date must be today or later",
    ),
  // Admin-only optional fields (not shown on customer checkout)
  cover_end_date: z.string().optional(),
  policy_number: z.string().optional(),
  // Cover-expiry emails after invoice is paid (both admin + customer). Forms default to false.
  reminders_enabled: z.boolean().optional(),
  // Admin only when cover length is ≤ 30 days ("" = cleared / not shown)
  issue_reason: z.union([z.enum(MOTOR_ISSUE_REASON_VALUES), z.literal("")]).optional(),
  other_reason: z.string().optional(),
  // Set true after user confirms DMVIC ER007 gap override in the popup
  // (not the ValidateDoubleInsurance preflight — that runs separately before submit)
  validate_double_insurance: z.boolean().optional(),
  // Required true when validate_double_insurance is true (set from override popup)
  is_logbook_verified: z.boolean().optional(),
  // Optional note sent to DMVIC ConfirmCertificateIssuance
  additional_comments: z.string().max(200).optional(),
  // total_payable: z.string().min(1, "Total payable is required"),
}).superRefine((data, ctx) => {
  const endDate = data.cover_end_date?.trim()
  const startDate = data.cover_start_date

  if (endDate && startDate) {
    if (endDate <= startDate) {
      ctx.addIssue({
        code: "custom",
        message: "Cover end date must be after the cover start date",
        path: ["cover_end_date"],
      })
      return
    }

    // Same calendar day next year, minus 1 day (local YMD — avoids UTC off-by-one in Kenya)
    const maxEndString = maxCoverEndDate(startDate, 12)

    if (endDate > maxEndString) {
      ctx.addIssue({
        code: "custom",
        message: `Cover end date must not exceed ${maxEndString}`,
        path: ["cover_end_date"],
      })
      return
    }
  }

  // Short cover (admin): require reason; "Other" needs free-text
  if (isShortMotorCover(startDate, endDate)) {
    const reason = data.issue_reason?.trim()
    if (!reason) {
      ctx.addIssue({
        code: "custom",
        message: "Reason to Issue 1 Month is required for covers of 30 days or less",
        path: ["issue_reason"],
      })
      return
    }

    if (reason === "other" && !data.other_reason?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Please describe the other reason",
        path: ["other_reason"],
      })
    }
  }
})

// Base payment schema with common fields
const BasePaymentSchema = z.object({
  payment_plans: z.string().optional(),
  first_installment: z.string().optional(),
  second_installment: z.string().optional(),
  third_installment: z.string().optional(),
  payment_method: z.enum(["mpesa", "card", "pesapal", "paypal", "credit", "cash"]),
})

const PaymentProofFileSchema = z
  .any()
  .refine((file) => file instanceof File, "Upload receipt or proof of payment")
  .refine(
    (file) => ACCEPTED_FILE_TYPES.includes(file?.type),
    "Only .jpg, .jpeg, .png and .pdf formats are supported."
  )

// Mpesa specific fields
const MpesaPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("mpesa"),
  invoice_id: z.string(),
  phone_number: z.string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(/^(?:\+254|254|0)?[17]\d{8}$/, "Invalid Kenyan phone number"),
  amount: z.number().positive("Amount must be greater than 0"),
  mpesa_transaction_code: z.string().optional().or(z.literal("")),
})

// Card payment provider selection
const CardPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("card"),
  card_provider: z.enum(["paystack", "pesapal", "dpo"], {
    error: "Select a payment provider",
  }),
  invoice_id: z.string().optional(),
  paystack_email: z
    .string()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  pesapal_email: z
    .string()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  phone_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => !value || /^(?:\+254|254|0)?[17]\d{8}$/.test(value),
      "Invalid Kenyan phone number"
    ),
}).superRefine((data, ctx) => {
  if (data.card_provider === "paystack") {
    if (!data.invoice_id?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invoice is required",
        path: ["invoice_id"],
      })
    }

    if (!data.paystack_email?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter an email address for Paystack checkout",
        path: ["paystack_email"],
      })
    }
    return
  }

  if (data.card_provider === "pesapal") {
    if (!data.invoice_id?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invoice is required",
        path: ["invoice_id"],
      })
    }

    const hasPhone = Boolean(data.phone_number?.trim())
    const hasEmail = Boolean(data.pesapal_email?.trim())

    if (!hasPhone && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a phone number or email address for Pesapal checkout",
        path: ["phone_number"],
      })
    }
  }
})

// Pesapal specific fields
const PesapalPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("pesapal"),
  invoice_id: z.string().min(1, "Invoice is required"),
  phone_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => !value || /^(?:\+254|254|0)?[17]\d{8}$/.test(value),
      "Invalid Kenyan phone number"
    ),
  pesapal_email: z
    .string()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
}).superRefine((data, ctx) => {
  const hasPhone = Boolean(data.phone_number?.trim())
  const hasEmail = Boolean(data.pesapal_email?.trim())

  if (!hasPhone && !hasEmail) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enter a phone number or email address for Pesapal checkout",
      path: ["phone_number"],
    })
  }
})

const PaypalPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("paypal"),
  paypal_email: z.string().email("Enter a valid PayPal email address"),
})

const CreditPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("credit"),
  invoice_id: z.string().min(1, "Invoice is required"),
  available_credit: z.string().optional().or(z.literal("")),
  unsettled_credit: z.string().optional().or(z.literal("")),
  unsettled_credit_limit: z.string().optional().or(z.literal("")),
  credit_acknowledged: z.boolean().refine((val) => val === true, {
    message: "You must acknowledge the credit terms to proceed",
  }),
})

const CashPaymentSchema = BasePaymentSchema.extend({
  payment_method: z.literal("cash"),
  invoice_id: z.string().min(1, "Invoice is required"),
  payment_proof_receipt: PaymentProofFileSchema,
})

// Discriminated union for payment methods
export const PaymentDetailsSchema = z.discriminatedUnion("payment_method", [
  MpesaPaymentSchema,
  CardPaymentSchema,
  PesapalPaymentSchema,
  PaypalPaymentSchema,
  CreditPaymentSchema,
  CashPaymentSchema,
])

export const OrganizationSchema = z.object({
  name: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .max(100, "Organization name is too long"),
  organization_type: z
    .string()
    .min(2, "Organization type must be at least 2 characters")
    .max(100, "Organization type is too long"),
  domain: z
    .string()
    .min(2, "Acensure subdomain is required")
    .max(63, "Subdomain is too long")
    .regex(
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
      "Use lowercase letters, numbers, and hyphens only (no dots/spaces)"
    ),
  hq_location: z
    .string()
    .min(1, "HQ location is required"),
  admin_id: z
    .string()
    .min(1, "Admin ID is required"),
  logo: z
    .any()
    .refine((file) => file instanceof File, "Attach a Logo")
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Logo must be jpeg, png, jpg, or webp"
    ),
})

export const OrganizationEditSchema = z.object({
  name: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .max(100, "Organization name is too long"),
  organization_type: z
    .string()
    .min(2, "Organization type must be at least 2 characters")
    .max(100, "Organization type is too long"),
  admin_id: z
    .string()
    .min(1, "Admin ID is required"),
})

export const UsersSchema = z.object({
  name: z
    .string()
    .min(2, "user name must be at least 2 characters")
    .max(100, "user name is too long"),
  email: z
    .string()
    .email("Invalid email address")
    .min(2, "Email must be at least 2 characters")
    .max(100, "Email is too long"),
  // all countries phone number
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(
      /^(?:\+?\d{1,3})?[ -]?\d{6,14}$/,
      "Invalid phone number format"
    ),
  country: z.string()
    .min(1, "At least one country must be selected"),
})

export const AddLocationSchema = z.object({
  organization_id: z
    .union([z.string(), z.number()])
    .refine((value) => String(value).trim().length > 0, "Organization is required"),
  initials: z
    .string()
    .min(2, "Initials must be at least 2 characters")
    .max(10, "Initials cannot exceed 10 characters"),
  country_id: z
    .string()
    .min(1, "Country is required"),
  logo: z
    .any()
    .optional()
    .refine(
      (file) => !file || file instanceof File,
      "Logo must be a valid file"
    )
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Logo must be jpeg, png, jpg, or webp"
    ),
})

export const EditLocationSchema = z.object({
  // organization_id: z
  //   .union([z.string(), z.number()])
  //   .refine((value) => String(value).trim().length > 0, "Organization is required"),
  // initials: z
  //   .string()
  //   .min(2, "Initials must be at least 2 characters")
  //   .max(10, "Initials cannot exceed 10 characters"),
  country_id: z
    .string()
    .min(1, "Country is required"),
  logo: z
    .any()
    .optional()
    .refine(
      (file) => !file || file instanceof File,
      "Logo must be a valid file"
    )
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Logo must be jpeg, png, jpg, or webp"
    ),
})

const refineUniqueOrganizationLocationProducts = (
  rows: Array<{ product: string }>,
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = ["product"]
) => {
  const seen = new Set<string>()
  rows.forEach((row, index) => {
    const value = String(row.product ?? "").trim()
    if (!value) return

    if (
      !PRODUCT_TYPE_VALUES.includes(
        value as (typeof PRODUCT_TYPE_VALUES)[number]
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid product type",
        path: [...pathPrefix, index, "product"],
      })
      return
    }

    if (seen.has(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "This product type is already selected",
        path: [...pathPrefix, index, "product"],
      })
      return
    }

    seen.add(value)
  })
}

const OrganizationLocationProductCreateRowSchema = z.object({
  product: z.string(),
  access_public: z.boolean(),
})

const OrganizationLocationProductEditRowSchema = z.object({
  product: z.string(),
  access_public: z.boolean(),
  product_status: z.boolean(),
})

export const OrganizationLocationCreateSchema = z
  .object({
    organization_id: z
      .union([z.string(), z.number()])
      .refine((value) => String(value).trim().length > 0, "Organization is required"),
    initials: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine((value) => String(value ?? "").length === 0 || String(value).length >= 2, {
        message: "Initials must be at least 2 characters",
      })
      .refine((value) => String(value ?? "").length === 0 || String(value).length <= 10, {
        message: "Initials cannot exceed 10 characters",
      }),
    country_id: z.string().min(1, "Country is required"),
    logo: z
      .any()
      .optional()
      .refine((file) => !file || file instanceof File, "Logo must be a valid file")
      .refine(
        (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
        "Logo must be jpeg, png, jpg, or webp"
      ),
    product: z.array(OrganizationLocationProductCreateRowSchema),
  })
  .superRefine((data, ctx) => {
    refineUniqueOrganizationLocationProducts(data.product, ctx)
  })

export const OrganizationLocationEditSchema = z
  .object({
    initials: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine((value) => String(value ?? "").length === 0 || String(value).length >= 2, {
        message: "Initials must be at least 2 characters",
      })
      .refine((value) => String(value ?? "").length === 0 || String(value).length <= 10, {
        message: "Initials cannot exceed 10 characters",
      }),
    country_id: z.string().min(1, "Country is required"),
    logo: z
      .any()
      .optional()
      .refine((file) => !file || file instanceof File, "Logo must be a valid file")
      .refine(
        (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
        "Logo must be jpeg, png, jpg, or webp"
      ),
    product: z.array(OrganizationLocationProductEditRowSchema),
    motor_rules: z
      .array(
        z.object({
          id: z.number().optional(),
          product_id: z.string().optional().or(z.literal("")),
          benefit_id: z.string().optional().or(z.literal("")),
          allow_unselect: z.boolean().optional(),
        })
      )
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    refineUniqueOrganizationLocationProducts(data.product, ctx)
  })

const ACCEPTED_BROCHURE_MIME_TYPES = [
  "application/pdf",
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]

const ACCEPTED_BROCHURE_EXTENSIONS = [
  ".pdf",
  ".csv",
  ".xls",
  ".xlsx",
  ".docx",
]

const isValidBrochureFile = (file: File) => {
  const fileName = file.name.toLowerCase()
  const hasAllowedExtension = ACCEPTED_BROCHURE_EXTENSIONS.some((ext) =>
    fileName.endsWith(ext)
  )
  const hasAllowedMimeType = ACCEPTED_BROCHURE_MIME_TYPES.includes(file.type)
  return hasAllowedExtension || hasAllowedMimeType
}

export const CreateCoverTypeSchema = z.object({
  name: z
    .string()
    .min(2, "Cover type name must be at least 2 characters")
    .max(100, "Cover type name is too long"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
})

export const CreateCoveringSchema = z.object({
  name: z
    .string()
    .min(2, "Motor Covering name must be at least 2 characters")
    .max(100, "Motor Covering name is too long"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
})

export const CreateVehicleClassesSchema = z.object({
  name: z
    .string()
    .min(2, "Vehicle class name must be at least 2 characters")
    .max(100, "Vehicle class name is too long"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
})

/**
 * Travel Coverage form. Multi-selects keep taxonomy ids as strings;
 * buildTravelCoveragePayload() turns them into number[] for the API.
 */
export const TravelCoverageSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Coverage name must be at least 2 characters")
      .max(255, "Coverage name is too long"),
    description: z
      .string()
      .max(255, "Description is too long")
      .optional()
      .or(z.literal("")),
    continents: z
      .array(z.string().min(1))
      .min(1, "Select at least one continent"),
    included_countries: z.array(z.string()).default([]),
    exclude_countries: z.array(z.string()).default([]),
  })
  .superRefine((data, ctx) => {
    const included = new Set(data.included_countries)
    const overlap = data.exclude_countries.filter((id) => included.has(id))
    if (overlap.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Exclude countries cannot overlap with included countries",
        path: ["exclude_countries"],
      })
    }
  })

export const CreateVehicleUsesSchema = z.object({
  name: z
    .string()
    .min(2, "Vehicle use name must be at least 2 characters")
    .max(100, "Vehicle use name is too long"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
  class: z
    .string()
    .min(1, "Class is required"),
  covering: z
    .array(z.string().min(1))
    .min(1, "At least one covering is required"),
})

export const CreateMotorAddonBenefitsSchema = z.object({
  name: z
    .string()
    .min(2, "Addon benefit name must be at least 2 characters")
    .max(100, "Addon benefit name is too long"),
  group: z
    .string()
    .min(2, "Addon benefit group must be selected"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
})

export const CreateMotorDetailedBenefitsSchema = z.object({
  name: z
    .string()
    .min(2, "Detailed benefit name must be at least 2 characters")
    .max(100, "Detailed benefit name is too long"),
  short_name: z
    .string()
    .max(100, "Detailed benefit short name is too long")
    .optional()
    .or(z.literal("")),
  group: z
    .string()
    .min(1, "Group is required"),
  reference: z
    .string()
    .min(1, "Reference is required"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
})

const numericCoerce = z.union([
  z.number(),
  z.string().refine((val) => !isNaN(Number(val)) && val !== "", {
    message: "Must be a valid number",
  }).transform((val) => Number(val)),
]);

/** Optional number field: empty input becomes null for the API */
const optionalNumericField = z
  .union([numericCoerce, z.literal(""), z.undefined()])
  .optional()
  .transform((val) => (val === "" || val === undefined ? null : val));

/** Optional taxonomy id: empty input becomes null for the API */
const optionalIdField = z
  .union([z.string().min(1), z.literal(""), z.undefined()])
  .optional()
  .transform((val) => (val === "" || val === undefined ? null : val));

export const CreateMotorProductRatesSchema = z.object({
  coverfor_id: z.string().min(1, "Cover for is required"),
  covertype_id: z.string().min(1, "Cover type is required"),
  covering_id: z.string().min(1, "Covering is required"),
  usedfor_id: z.string().min(1, "Used for is required"),
  bodytype_id: optionalIdField,
  used_tonnage_id: optionalIdField,
  min_tonnage: optionalNumericField,
  max_tonnage: optionalNumericField,

  is_all_sum: z.boolean(),
  valued_from: optionalNumericField,
  valued_to: optionalNumericField,

  is_all_age: z.boolean(),
  age_from: optionalNumericField,
  age_to: optionalNumericField,

  rate: optionalNumericField,
  minimum: optionalNumericField.transform((val) => (val === null ? 0 : val)),
  pll: optionalNumericField,

  is_fleet: z.boolean(),
  min_fleet: optionalNumericField,
  max_fleet: optionalNumericField,

  target_audience: z.string(),
  cover_target: z.string(),
  min_age: optionalNumericField,
  max_age: optionalNumericField,
  start_date: z.string().min(1, "Start date is required"),
  expiry_date: z.string().min(1, "Expiry date is required"),
  is_active: z.boolean(),
  makemodel_offered: z.array(z.number()),
  makemodel_notoffered: z.array(z.number()),
  meta: z.array(z.object({
    key: z.string(),
    value: z.string()
  }))
})
  .refine((data) => {
    const from = data.valued_from != null ? Number(data.valued_from) : null;
    const to = data.valued_to != null ? Number(data.valued_to) : null;

    if (from !== null && to !== null && !isNaN(from) && !isNaN(to)) {
      return to >= from;
    }
    return true;
  }, {
    message: "Valued To must be greater than or equal to Valued From",
    path: ["valued_to"]
  })
  .refine((data) => {
    const from = data.age_from != null ? Number(data.age_from) : null;
    const to = data.age_to != null ? Number(data.age_to) : null;

    if (from !== null && to !== null && !isNaN(from) && !isNaN(to)) {
      return to >= from;
    }
    return true;
  }, {
    message: "Age To must be greater than or equal to Age From",
    path: ["age_to"]
  })
  .refine((data) => {
    const min = data.min_fleet != null ? Number(data.min_fleet) : null;
    const max = data.max_fleet != null ? Number(data.max_fleet) : null;

    if (min !== null && max !== null && !isNaN(min) && !isNaN(max)) {
      return max >= min;
    }
    return true;
  }, {
    message: "Max Fleet must be greater than or equal to Min Fleet",
    path: ["max_fleet"]
  });

export const CreateMotorRateBenefitsSchema = z
  .object({
    benefit_id: z.string().min(1, "Benefit is required"),
    rate: optionalNumericField,
    minimum: optionalNumericField,
    benefit_type: z.string().optional().or(z.literal("")),
    description: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    // Inclusive benefits do not add premium — rate and minimum may both be empty.
    if (data.benefit_type === "Inclusive") {
      return;
    }

    if (data.rate == null && data.minimum == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one of rate or minimum must have a value.",
        path: ["rate"],
      });
    }
  });

export const CreateMotorRateExcessBenefitsSchema = z.object({
  detail_benefit_id: z.string().min(1, "Common benefit is required"),
  detail_type: z.enum(["Benefit", "Excess", "Both"], {
    error: "Detail type is required",
  }),
  // API: key required, value optional
  key: z.string().trim().min(1, "Key is required"),
  value: z.string().optional().or(z.literal("")),
  detail_highlight: z.enum(["true", "false"]).optional().or(z.literal("")),
  product_rate_id: z.string().optional(),
})

export const CreateProductSchema = z.object({
  organization_location_id: z.string().min(1, "Organization location is required"),
  name: z
    .string()
    .min(2, "Product name must be at least 2 characters")
    .max(100, "Product name is too long"),
  officename: z
    .string()
    .min(2, "Office name must be at least 2 characters")
    .max(100, "Office name is too long"),
  description: z
    .string()
    .max(1000, "Description is too long")
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => !value || value.length >= 5,
      "Description must be at least 5 characters"
    ),
  access: z.string().min(1, "Access level is required"),
  for_public: z.enum(["true", "false"], {
    error: "Target audience is required",
  }),
  start_date: z.string().optional().or(z.literal("")),
  expiry_date: z.string().optional().or(z.literal("")),
  brochure: z
    .array(z.instanceof(File))
    .optional()
    .refine(
      (files) => !files?.length || files.every(isValidBrochureFile),
      "Brochure files must be PDF, CSV, XLS, XLSX, or DOCX"
    ),
  organization_location_ids: z
    .string()
    .min(1, "Organization location is required"),
})
  .refine(
    (data) => {
      if (!data.start_date || !data.expiry_date) return true
      return new Date(data.expiry_date) >= new Date(data.start_date)
    },
    {
      message: "Expiry date must be after or equal to start date",
      path: ["expiry_date"],
    }
  )

export const EditProductSchema = z.object({
  organization_location_id: z.string().min(1, "Organization location is required"),
  name: z
    .string()
    .min(2, "Product name must be at least 2 characters")
    .max(100, "Product name is too long"),
  officename: z
    .string()
    .min(2, "Office name must be at least 2 characters")
    .max(100, "Office name is too long"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description is too long"),
  access: z.string().min(1, "Access level is required"),
  for_public: z.enum(["true", "false"], {
    error: "Target audience is required",
  }),
  start_date: z.string().min(1, "Start date is required"),
  expiry_date: z.string().min(1, "Expiry date is required"),
  brochure: z
    .array(z.instanceof(File))
    .refine(
      (files) => files.every(isValidBrochureFile),
      "Brochure files must be PDF, CSV, XLS, XLSX, or DOCX"
    ),
  organization_location_ids: z
    .string()
    .optional()
    .or(z.literal("")),
})
  .refine(
    (data) => new Date(data.expiry_date) >= new Date(data.start_date),
    {
      message: "Expiry date must be after or equal to start date",
      path: ["expiry_date"],
    }
  )

export const SendViaEmailSchema = z.object({
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  is_self: z.boolean().or(z.literal("")),
  quote_type: z.string().min(1, "Quote type is required").or(z.literal("")),
  product_id: z.string().min(1, "Product ID is required").or(z.literal("")),
  rate_id: z.string().min(1, "Rate ID is required").or(z.literal("")),
  products: z.array(z.object({
    product_id: z.string().optional().or(z.literal("")),
    rate_id: z.string().optional().or(z.literal("")),
  }))
})

export const SendMessageSchema = z.object({
  message: z.string().min(2, "Message must be at least 2 characters").max(1000, "Message is too long").optional().or(z.literal("")),
})

export const ContactUsSchema = z.object({
  first_name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  last_name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  email: z.string().email("Invalid email address").min(2, "Email must be at least 2 characters").max(100, "Email is too long"),
  subject: z.string().min(2, "Subject must be at least 2 characters").max(200, "Subject is too long"),
  message: z.string().min(5, "Message must be at least 5 characters").max(2000, "Message is too long"),
});

/**
 * Organization member (location staff user) create/edit.
 * Roles are kept as strings because the multi-select works with string values;
 * they are converted to numbers right before the API call.
 */
export const OrganizationMemberCreateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  email: z
    .string()
    .email("Invalid email address")
    .min(2, "Email must be at least 2 characters")
    .max(100, "Email is too long"),
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits")
    .optional()
    .or(z.literal("")),
  roles: z.array(z.string()).min(1, "Select at least one role"),
  profile_picture: z
    .any()
    .optional()
    .refine(
      (file) => !file || file instanceof File,
      "Profile picture must be a valid file"
    )
    .refine(
      (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
      "Profile picture must be jpeg, png, jpg, or webp"
    ),
})

export const OrganizationMemberEditSchema = OrganizationMemberCreateSchema

/** Organization role create/edit - authority is sent as hidden default "comp" */
export const RoleCreateSchema = z.object({
  name: z.string().min(2, "Role name is required").max(100),
  description: z.string().max(500).optional().or(z.literal("")),
  modules: z.array(z.string()).min(1, "Select at least one module"),
  org_id: z.union([z.string(), z.number()]).refine(
    (value) => String(value).trim().length > 0,
    "Organization is required"
  ),
})

export const RoleEditSchema = RoleCreateSchema

export const PoolSettingsSchema = z.object({
  total_available: z.coerce.number().min(0, "Pool ceiling must be 0 or more"),
  requires_approval: z.boolean(),
  auto_approve_threshold: z.coerce.number().min(0).optional().nullable(),
  finance_can_override_without_payment: z.boolean(),
  finance_role_id: z.union([z.string(), z.number()]).optional().nullable(),
  overall_manager_role_id: z.union([z.string(), z.number()]).optional().nullable(),
}).superRefine((data, ctx) => {
  if (data.requires_approval && (data.auto_approve_threshold === undefined || data.auto_approve_threshold === null)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Auto-approve threshold is required when approval is enabled",
      path: ["auto_approve_threshold"],
    })
  }
})
export const AllocateCreditSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  minimum_spend_threshold: z.coerce.number().min(0, "Minimum threshold must be 0 or more"),
})

/** First-time / picker allocate - same fields plus which eligible user to assign. */
export const AllocateNewCreditSchema = AllocateCreditSchema.extend({
  user_id: z.union([z.string(), z.number()]).refine(
    (value) => String(value).trim().length > 0,
    "Select a user"
  ),
})

export const AdjustmentSchema = z.object({
  user_id: z.union([z.string(), z.number()]).refine(
    (value) => String(value).trim().length > 0,
    "Select a user"
  ),
  amount: z.coerce.number().refine((val) => val !== 0, "Amount cannot be zero"),
  type: z.enum(["refund", "write_off", "manual_charge", "correction"]),
  reason: z.string().min(3, "Reason is required").max(500),
})

export const RejectApprovalSchema = z.object({
  reason: z.string().min(3, "Rejection reason is required").max(500),
})

export const CreateSettlementSchema = z
  .object({
    payment_gateway: z.enum(["pesapal", "mpesa", "paystack"]),
    phone: z.string().optional(),
    email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const phone = data.phone?.trim()
    const email = data.email?.trim()

    if (data.payment_gateway === "mpesa" && !phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone number is required for M-Pesa",
        path: ["phone"],
      })
    }

    if (data.payment_gateway === "pesapal" && !phone && !email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Phone or email is required for Pesapal",
        path: ["phone"],
      })
    }

    if (data.payment_gateway === "paystack" && !email) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email is required for Paystack",
        path: ["email"],
      })
    }
  })

export const ParameterSchema = z
  .object({
    organization_id: z.coerce
      .number()
      .int()
      .positive("Organization is required"),
    product: z
      .string()
      .min(1, "Product type is required"),
    code: z
      .string()
      .min(1, "Parameter code is required")
      .max(20, "Parameter code must not exceed 20 characters"),
    name: z
      .string()
      .min(1, "Parameter name is required")
      .max(200, "Parameter name must not exceed 200 characters"),
    kind: z
      .string()
      .min(1, "Parameter kind is required"),
    value_mode: z.enum(["percentage", "amount"], {
      message: "Value mode is required",
    }),
    percentage: z.coerce
      .number()
      .min(0, "Percentage cannot be negative")
      .max(100, "Percentage cannot exceed 100")
      .nullable(),
    amount: z.coerce
      .number()
      .min(0, "Amount cannot be negative")
      .nullable(),
    calculation_base: z
      .string()
      .min(1, "Calculation base is required"),
    payee: z
      .string()
      .min(1, "Payee is required"),
  })
  .superRefine((data, ctx) => {
    if (data.value_mode === "percentage") {
      if (data.percentage === null || data.percentage === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["percentage"],
          message: "Percentage is required",
        });
      }
    }
    if (data.value_mode === "amount") {
      if (data.amount === null || data.amount === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["amount"],
          message: "Amount is required",
        });
      }
    }
  });

export const CreditTransactionSchema = z.object({
  status: z.string().optional(),
})


// travel schema
export const TravellerDetailsSchema = z.object({
  first_name: z
    .string()
    .min(2, "First name is required")
    .max(50),

  sur_name: z
    .string()
    .min(2, "Last name is required")
    .max(50),

  email: z
    .string()
    .email("Invalid email address")
    .min(5)
    .max(32)
    .optional()
    .or(z.literal("")),

  phone: z
    .string()
    .min(7, "Invalid phone number")
    .optional()
    .or(z.literal("")),

  d_o_b: z
    .string()
    .min(1, "Date of birth is required"),

  nationality: z
    .string()
    .min(1, "Select a country"),
})

/** Local calendar YYYY-MM-DD (avoids UTC shift from toISOString). */
export function travelLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** Add whole calendar days to a YYYY-MM-DD string. */
export function travelAddDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number)
  if (!y || !m || !d) {
    return isoDate
  }
  const next = new Date(y, m - 1, d)
  next.setDate(next.getDate() + days)
  return travelLocalIsoDate(next)
}

/** One person covered on a travel quotation */
export const TravelQuotationTravelerSchema = z.object({
  first_name: z
    .string()
    .min(2, "First name is required")
    .max(50, "First name cannot exceed 50 characters"),
  middle_name: z
    .string()
    .max(50, "Middle name cannot exceed 50 characters")
    .optional()
    .or(z.literal("")),
  surname: z
    .string()
    .min(2, "Surname is required")
    .max(50, "Surname cannot exceed 50 characters"),
  date_of_birth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((dob) => dob <= travelLocalIsoDate(), {
      message: "Date of birth cannot be after today",
    }),
  email: z
    .string()
    .email("Invalid email address")
    .min(5, "Email is required")
    .max(100, "Email cannot exceed 100 characters"),
  phone: z
    .string()
    .min(7, "Phone number is required")
    .max(20, "Phone number cannot exceed 20 characters"),
  nationality: z
    .string()
    .min(1, "Nationality is required"),
})

/**
 * Combined progressive Travel quotation form:
 * Bound → countries / Travel As → dates / trip / reason → travelers
 */
export const TravelQuotationSchema = z
  .object({
    bound: z.enum(["Inbound", "Outbound"], {
      message: "Please select Inbound or Outbound",
    }),
    country_of_departure: z
      .string()
      .min(1, "Please select your departure country"),
    country_of_arrival: z
      .string()
      .min(1, "Please select your arrival country"),
    travel_as: z.enum(
      ["Individual", "Family", "Group", "Student", "Corporate"],
      { message: "Please select how you are travelling" },
    ),
    date_of_departure: z
      .string()
      .min(1, "Departure date is required"),
    date_of_return: z
      .string()
      .min(1, "Return date is required"),
    type_of_trip: z.enum(["Single", "Multi", "Annual"], {
      message: "Please select the type of trip",
    }),
    reason_for_travel: z
      .string()
      .min(1, "Reason for travel is required"),
    travelers: z
      .array(TravelQuotationTravelerSchema)
      .min(1, "Add at least one traveler"),
  })
  .superRefine((data, ctx) => {
    const today = travelLocalIsoDate()

    if (data.date_of_departure && data.date_of_departure < today) {
      ctx.addIssue({
        code: "custom",
        path: ["date_of_departure"],
        message: "Departure date cannot be before today",
      })
    }

    if (data.date_of_departure && data.date_of_return) {
      const minReturn = travelAddDaysIso(data.date_of_departure, 1)
      if (data.date_of_return < minReturn) {
        ctx.addIssue({
          code: "custom",
          path: ["date_of_return"],
          message: "Return date must be at least the day after departure",
        })
      }
    }

    if (data.travel_as === "Individual" && data.travelers.length > 1) {
      ctx.addIssue({
        code: "custom",
        path: ["travelers"],
        message: "Individual travel allows only one traveler",
      })
    }
  })

/**
 * Admin Travel start form = trip/travelers + office/member fields.
 * Travel API mapping (do not copy Motor): Your Agency → agency_id,
 * On behalf → processed_by_organization_id.
 */
export const AdminTravelQuotationSchema = TravelQuotationSchema.and(
  z.object({
    full_name: z.string().max(100).optional().or(z.literal("")),
    email: z
      .string()
      .email("Invalid email address")
      .max(100)
      .optional()
      .or(z.literal("")),
    phone: z.string().max(20).optional().or(z.literal("")),
    user_id: z.string().optional().or(z.literal("")),
    country_id: z.string().optional().or(z.literal("")),
    /** Your Agency (Agent / Organization location) — Travel API agency_id */
    agency_id: z.string().min(1, "Your agency is required"),
    /** On behalf of (Partner / Company / Organization) — Travel API processed_by_organization_id */
    processed_by_organization_id: z.string().optional().or(z.literal("")),
    referral_id: z.string().max(50).optional().or(z.literal("")),
    /** When customer is not found: checked = create account (is_guest false on submit). */
    create_customer_account: z.boolean().optional(),
  })
)

/** One traveller row for travel purchase KYC (multipart travelers[i]). */
const TravelKycTravelerSchema = z.object({
  first_name: z
    .string()
    .min(2, "First name is required")
    .max(50, "First name cannot exceed 50 characters"),

  middle_name: z
    .string()
    .max(50, "Middle name cannot exceed 50 characters")
    .optional()
    .or(z.literal("")),

  surname: z
    .string()
    .min(2, "Surname is required")
    .max(50, "Surname cannot exceed 50 characters"),

  email: z
    .string()
    .email("Invalid email address")
    .max(100, "Email cannot exceed 100 characters"),

  // Optional — children may reuse a senior traveller's phone
  phone: z
    .string()
    .max(20, "Phone number cannot exceed 20 characters")
    .optional()
    .or(z.literal("")),

  date_of_birth: z
    .string()
    .min(1, "Date of birth is required"),

  nationality: z
    .string()
    .min(1, "Nationality is required"),

  passport_number: z
    .string()
    .min(2, "Passport number is required")
    .max(30, "Passport number cannot exceed 30 characters"),

  // Cannon policy enums (also used for non-Cannon; harmless extras)
  gender: z.enum(["Male", "Female"], {
    required_error: "Gender is required",
    invalid_type_error: "Gender must be Male or Female",
  }),

  relationship: z.enum(["Self", "Husband", "Wife", "Parent", "Child"], {
    required_error: "Relationship is required",
    invalid_type_error: "Select a valid relationship",
  }),

  medical_condition: z.enum(["None"], {
    required_error: "Medical condition is required",
    invalid_type_error: "Medical condition must be None for now",
  }),

  // Emergency contact for Cannon (next of kin)
  next_of_kin_name: z
    .string()
    .min(2, "Emergency contact name is required")
    .max(191, "Emergency contact name cannot exceed 191 characters"),

  next_of_kin_phone: z
    .string()
    .min(1, "Emergency contact phone is required")
    .max(50, "Emergency contact phone cannot exceed 50 characters"),

  // Mandatory Personal KRA PIN (same format rule as Motor KYC)
  tax_number: KraPinSchema,

  physical_address: z
    .string()
    .min(1, "Physical address is required")
    .max(255, "Physical address cannot exceed 255 characters"),

  passport_attachment: requiredKycFile("Passport attachment is required"),

  // Mandatory KRA PIN certificate
  tax_certificate: requiredKycFile("KRA PIN certificate is required"),
})

export const TravelKycSchema = z.object({
  travelers: z
    .array(TravelKycTravelerSchema)
    .min(1, "At least one traveller is required"),
})

/**
 * When travel_as is Individual, principal relationship must be Self.
 * Call from the KYC page with travel_as from the quote session.
 */
export const refineTravelKycPrincipalSelf = (
  schema: typeof TravelKycSchema,
  travelAs: string | null | undefined,
) => {
  const normalized = String(travelAs ?? "individual").trim().toLowerCase()
  if (normalized === "family" || normalized === "group") {
    return schema
  }

  return schema.superRefine((data, ctx) => {
    const principal = data.travelers[0]
    if (principal && principal.relationship !== "Self") {
      ctx.addIssue({
        code: "custom",
        message: "The principal traveller relationship must be Self",
        path: ["travelers", 0, "relationship"],
      })
    }
  })
}
export const CreateDmvicStockSchema = z.object({
  // Insurer office (API field insurer_location_id). Broker org comes from X-Organization-Location-Id.
  // Stock is not typed here. The API sets the starting count.
  insurer_location_id: z.string().min(1, 'Insurer organization location is required'),
  product_type: z.string().min(1, 'Product type is required'),
  type_of_certificate: z.string().min(1, 'Certificate type is required'),
})
// Edit uses the same fields. Remaining stock is not part of this form.
export const EditDmvicStockSchema = CreateDmvicStockSchema

/** Per product: use own DMVIC stock/tokens, or another organization's. */
export const UpsertDmvicOrganizationSettingSchema = z
  .object({
    product: z.string().min(1, 'Product is required'),
    // true = this org's own DMVIC; false = borrow another org's
    is_self: z.boolean(),
    use_dmvic_of_organization_id: z.string().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.is_self) {
      const target = (data.use_dmvic_of_organization_id ?? '').trim()
      if (!target) {
        ctx.addIssue({
          code: 'custom',
          message: 'Select whose DMVIC credentials to use',
          path: ['use_dmvic_of_organization_id'],
        })
      }
    }
  })

const dmvicPolicyNumberRuleBase = z.object({
  template: z
    .string()
    .min(1, 'Template is required')
    .max(255),

  series: z
    .string()
    .min(1, 'Series is required')
    .max(255),

  sequence_placeholder: z
    .string()
    .min(1, 'Sequence placeholder is required')
    .max(20),

  stock: z
    .coerce
    .number()
    .int()
    .min(2, 'Stock must be at least 2'),

  sequence_start: z
    .string()
    .regex(/^\d+$/, 'Sequence start must be numeric'),

  maintain_policy_number: z.boolean(),

  effective_from: z
    .string()
    .min(1, 'Effective from date is required'),

  effective_until: z
    .string()
    .optional()
    .or(z.literal('')),
});

export const CreateDmvicPolicyNumberRuleSchema =
  dmvicPolicyNumberRuleBase
    .extend({
      dmvic_stock_id: z
        .coerce
        .number()
        .int()
        .positive('Stock is required'),
    })
    .superRefine((data, ctx) => {
      if (
        data.sequence_placeholder !== '' &&
        !data.template.includes(data.sequence_placeholder)
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Sequence placeholder must exist in the template',
          path: ['sequence_placeholder'],
        });
      }

      if (
        data.effective_until &&
        data.effective_until !== '' &&
        data.effective_from &&
        data.effective_until < data.effective_from
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Effective until must be on or after effective from',
          path: ['effective_until'],
        });
      }
    });

export const EditDmvicPolicyNumberRuleSchema = dmvicPolicyNumberRuleBase.superRefine(
  (data, ctx) => {
    if (
      data.sequence_placeholder !== '' &&
      !data.template.includes(data.sequence_placeholder)
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Sequence placeholder must exist in the template',
        path: ['sequence_placeholder'],
      })
    }
    if (
      data.effective_until &&
      data.effective_until !== '' &&
      data.effective_from &&
      data.effective_until < data.effective_from
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Effective until must be on or after effective from',
        path: ['effective_until'],
      })
    }
  },
)

/** ATU multi-currency — create currency form (is_auto UI uses "1" | "0") */
export const CreateCurrencySchema = z
  .object({
    code: z
      .string()
      .trim()
      .max(4, 'Currency code must be 3–4 characters')
      .optional()
      .or(z.literal('')),
    symbol: z.string().trim().optional().or(z.literal('')),
    name: z.string().trim().optional().or(z.literal('')),
    rate: z.coerce.number({ message: 'Conversion rate is required' }).positive('Rate must be greater than zero'),
    is_auto: z.enum(['0', '1'], { message: 'Select Auto or Manual' }),
    fee: z.coerce.number().min(0, 'Fee cannot be negative').optional().nullable(),
    country_id: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const code = (data.code ?? '').trim()
    const symbol = (data.symbol ?? '').trim()
    if (!code && !symbol) {
      ctx.addIssue({
        code: 'custom',
        message: 'Provide a Currency Code or Currency Symbol',
        path: ['code'],
      })
    }
    if (code && (code.length < 3 || code.length > 4)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Currency code must be 3–4 characters',
        path: ['code'],
      })
    }
  })

/** ATU multi-currency — edit currency (API requires code + symbol) */
export const EditCurrencySchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Currency code must be 3–4 characters')
    .max(4, 'Currency code must be 3–4 characters'),
  symbol: z.string().trim().min(1, 'Currency symbol is required').max(10),
  name: z.string().trim().optional().or(z.literal('')),
  rate: z.coerce.number({ message: 'Conversion rate is required' }).positive('Rate must be greater than zero'),
  is_auto: z.enum(['0', '1'], { message: 'Select Auto or Manual' }),
  fee: z.coerce.number().min(0, 'Fee cannot be negative').optional().nullable(),
  country_id: z.string().optional().or(z.literal('')),
})

/** ATU multi-currency — configuration settings (editable fields only) */
export const MulticurrencySettingsSchema = z.object({
  apply_fees: z.boolean(),
  log_conversions: z.boolean(),
  round_precision: z.coerce
    .number()
    .int('Round precision must be a whole number')
    .min(0, 'Round precision must be 0–10')
    .max(10, 'Round precision must be 0–10'),
})

/**
 * Yes/No answers are stored as the strings "true" and "false".
 * ReusableSelect only keeps option values as strings.
 * buildTravelProductPayload() turns them into real booleans for the API.
 */
const travelYesNo = z.enum(["true", "false"], {
  error: "Select Yes or No",
})

/** Reserved keys stored as Yes/No API flags — not allowed in free-form custom_rules. */
const TRAVEL_API_RULE_KEYS = [
  "quotation_api",
  "policy_api",
  "payment_api",
  "certificate_api",
] as const

export const TravelProductSchema = z
  .object({
    organization_location_id: z.string().min(1, "Insurer is required"),
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(255, "Product name is too long"),
    officename: z
      .string()
      .trim()
      .max(255, "Office name is too long")
      .optional()
      .or(z.literal("")),
    levy_applied: travelYesNo,
    for_public: travelYesNo,
    currency: z.string().optional().or(z.literal("")),
    start_date: z.string().optional().or(z.literal("")),
    expiry_date: z.string().optional().or(z.literal("")),
    // "true" means the insurer prices this cover outside Acensure.
    is_external: travelYesNo,
    // Optional rows for organizations that can see a private product. Empty means none.
    organization_location_ids: z.array(
      z.object({
        organization_location_id: z.string(),
      })
    ),
    // Required only when is_external is "false". An external cover can leave these blank.
    coverages: z.array(
      z.object({
        coverage_id: z.string(),
        // Mirrors App\Enums\Ace\TravelBound (Inbound | Outbound)
        bound_type: z.enum(["Inbound", "Outbound"], {
          error: "Bound is required",
        }),
      })
    ),
    has_rules: travelYesNo,
    quotation_api: travelYesNo,
    policy_api: travelYesNo,
    payment_api: travelYesNo,
    certificate_api: travelYesNo,
    // Extra free-form key/value rows saved to product_travel_rules.
    custom_rules: z.array(
      z.object({
        key: z.string(),
        value: z.string(),
      })
    ),
  })
  .superRefine((data, ctx) => {
    if (data.start_date && data.expiry_date && data.expiry_date < data.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Expiry date must be after or equal to start date",
        path: ["expiry_date"],
      })
    }

    const seenKeys = new Set<string>()
    data.custom_rules.forEach((row, index) => {
      const key = row.key.trim()
      if (key === "") {
        // Blank rows are skipped on submit; only validate if value was filled.
        if (row.value.trim() !== "") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Key is required",
            path: ["custom_rules", index, "key"],
          })
        }
        return
      }

      if (
        (TRAVEL_API_RULE_KEYS as readonly string[]).includes(key)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "This key is reserved for the API Yes/No flags",
          path: ["custom_rules", index, "key"],
        })
      }

      const keyLower = key.toLowerCase()
      if (seenKeys.has(keyLower)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Key must be unique",
          path: ["custom_rules", index, "key"],
        })
      }
      seenKeys.add(keyLower)
    })

    if (data.is_external === "true") {
      return
    }

    if (data.coverages.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add at least one coverage",
        path: ["coverages"],
      })
    }

    data.coverages.forEach((row, index) => {
      if (row.coverage_id.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Coverage is required",
          path: ["coverages", index, "coverage_id"],
        })
      }
    })
  })

/**
 * One day-band row inside a travel rate group.
 * Optional id is kept on edit so the API can update that rate instead of creating a new one.
 */
const TravelRateRowSchema = z.object({
  id: z.string().optional().or(z.literal("")),
  min_days: z.string().optional().or(z.literal("")),
  max_days: z.string().optional().or(z.literal("")),
  trip: z.enum(["Single", "Multi", "Annual"], {
    error: "Trip type is required",
  }),
  premium: z.string().optional().or(z.literal("")),
  minimum: z.string().optional().or(z.literal("")),
  loading: z
    .string()
    .max(10, "Loading is too long")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .max(255, "Description is too long")
    .optional()
    .or(z.literal("")),
  is_active: travelYesNo,
})

/**
 * Travel rate group form: group fields + at least one nested rate row.
 * Numbers stay as strings in the form; buildTravelRateGroupPayload() converts them.
 */
export const TravelRateGroupSchema = z
  .object({
    plan: z.enum(["Individual", "Family", "Group", "Student", "Corporate"], {
      error: "Plan is required",
    }),
    charged: z.enum(["Once", "Daily"], {
      error: "Charged is required",
    }),
    billing: z.enum(["Per Person", "Per Family/Group"], {
      error: "Billing is required",
    }),
    min_age: z.string().optional().or(z.literal("")),
    max_age: z.string().optional().or(z.literal("")),
    min_member: z.string().optional().or(z.literal("")),
    max_member: z.string().optional().or(z.literal("")),
    start_date: z.string().optional().or(z.literal("")),
    expiry_date: z.string().optional().or(z.literal("")),
    is_maintenance: travelYesNo,
    rates: z.array(TravelRateRowSchema).min(1, "Add at least one rate band"),
  })
  .superRefine((data, ctx) => {
    if (data.start_date && data.expiry_date && data.expiry_date < data.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Expiry date must be after or equal to start date",
        path: ["expiry_date"],
      })
    }
    const minAge = data.min_age ? Number(data.min_age) : null
    const maxAge = data.max_age ? Number(data.max_age) : null
    if (minAge !== null && maxAge !== null && maxAge < minAge) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Max age must be greater than or equal to min age",
        path: ["max_age"],
      })
    }
    const minMember = data.min_member ? Number(data.min_member) : null
    const maxMember = data.max_member ? Number(data.max_member) : null
    if (minMember !== null && maxMember !== null && maxMember < minMember) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Max members must be greater than or equal to min members",
        path: ["max_member"],
      })
    }
    data.rates.forEach((row, index) => {
      const minDays = row.min_days ? Number(row.min_days) : null
      const maxDays = row.max_days ? Number(row.max_days) : null
      if (minDays !== null && maxDays !== null && maxDays < minDays) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Max days must be greater than or equal to min days",
          path: ["rates", index, "max_days"],
        })
      }
    })
  })

/**
 * Travel Benefit Section (taxonomy type benefittravel_section).
 * API accepts name only.
 */
export const TravelBenefitSectionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Section name must be at least 2 characters")
    .max(255, "Section name is too long"),
})

/**
 * Travel Reason / travel plan (taxonomy type travelplan).
 * Used as “Reason for Travel” on quotes. API accepts name only.
 */
export const TravelReasonSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Reason name must be at least 2 characters")
    .max(255, "Reason name is too long"),
})

/**
 * Travel Common Benefits catalog form.
 * UI labels → API: Benefit Type→type, Show In→group, Short Title→name, Full Benefit Title→title.
 */
export const TravelBenefitCommonSchema = z.object({
  type: z.string().min(1, "Benefit type is required"),
  group: z.string().min(1, "Show In is required"),
  name: z
    .string()
    .trim()
    .min(1, "Short title is required")
    .max(255, "Short title is too long"),
  title: z
    .string()
    .max(255, "Full benefit title is too long")
    .optional()
    .or(z.literal("")),
})

/**
 * One product-scoped travel benefit row (edit + each create row).
 * product_travel_ids is forced from the route — not a form field.
 * Benefit and excess are each optional, but at least one must be filled.
 */
export const TravelBenefitRowSchema = z
  .object({
    common_id: z.string().min(1, "Common benefit is required"),
    section_id: z.string().min(1, "Section is required"),
    name: z
      .string()
      .max(255, "Name is too long")
      .optional()
      .or(z.literal("")),
    benefit: z.string().optional().or(z.literal("")),
    excess: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    const hasBenefit = Boolean(data.benefit?.trim())
    const hasExcess = Boolean(data.excess?.trim())
    if (!hasBenefit && !hasExcess) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide benefit text or excess (at least one)",
        path: ["benefit"],
      })
    }
  })

/** Edit form = one benefit row. */
export const TravelBenefitSchema = TravelBenefitRowSchema

/**
 * Create form: one or more rows share one group_number on the API.
 * product_travel_ids is injected from the route productId.
 */
export const TravelBenefitCreateSchema = z.object({
  benefits: z
    .array(TravelBenefitRowSchema)
    .min(1, "Add at least one benefit row"),
})