/* eslint-disable react-refresh/only-export-components */
// routes.tsx
import { lazy, Suspense } from "react"
import { createBrowserRouter, Navigate } from "react-router-dom"
import { EPREFIX, EROUTES } from "./utils/enums"
import { ProtectedRoute, PublicRoute, CustomerPublicRoute } from "./hooks/hooks"
import { AdminModulePage } from "./auth/AdminModulePage"
import { MODULES, PURCHASE_MOTOR_MODULES, QUOTATION_MOTOR_MODULES } from "./auth/module-keys"
import Layout from "./Layout"
import SubdomainGuestGate from "./auth/subdomain-guest-gate"

const Loader = () => (
  <div className="flex h-screen w-full items-center justify-center">
    <div className="h-12 w-12 animate-spin rounded-full border-dotted border-4 border-[#C20C0C] border-t-[#C20C0C] animation-duration-[4s]" />
  </div>
)


function S({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Loader />}>{children}</Suspense>
}

// customer-facing pages
const Landingpage = lazy(() => import("./app/landing/page").then(m => ({ default: m.Landingpage })))
const ContactUsPage = lazy(() => import("./app/landing/contact-us/page").then(m => ({ default: m.ContactUsPage })))
const ProductsListPage = lazy(() => import("./app/landing/products/page").then(m => ({ default: m.ProductsListPage })))

const MotorLandingPage = lazy(() => import("./app/customer/motor/page").then(m => ({ default: m.MotorLandingPage })))
const StepPage = lazy(() => import("./app/customer/motor/steppers/steppage").then(m => ({ default: m.StepPage })))
const MarineLandingPage = lazy(() => import("./app/customer/marine/page").then(m => ({ default: m.MarineLandingPage })))
const MarineStepPage = lazy(() => import("./app/customer/marine/steppers/steppage").then(m => ({ default: m.MarineStepPage })))
const PesapalReturnPage = lazy(() => import("./app/customer/payment/pesapal/return/page").then(m => ({ default: m.PesapalReturnPage })))
const PaymentLayout = lazy(() => import("./app/payment/layout").then(m => ({ default: m.PaymentLayout })))
const MpesaReturnPage = lazy(() => import("./app/payment/mpesa/return/page").then(m => ({ default: m.MpesaReturnPage })))
const MpesaSuccessPage = lazy(() => import("./app/payment/mpesa/success/page").then(m => ({ default: m.MpesaSuccessPage })))
const MpesaFailedPage = lazy(() => import("./app/payment/mpesa/failed/page").then(m => ({ default: m.MpesaFailedPage })))
const CreditReturnPage = lazy(() => import("./app/payment/credit/return/page").then(m => ({ default: m.CreditReturnPage })))
const CreditSuccessPage = lazy(() => import("./app/payment/credit/success/page").then(m => ({ default: m.CreditSuccessPage })))
const PaymentCreditPendingPage = lazy(() => import("./app/payment/credit/pending/page").then(m => ({ default: m.CreditPendingPage })))
const CreditFailedPage = lazy(() => import("./app/payment/credit/failed/page").then(m => ({ default: m.CreditFailedPage })))
const PaystackReturnPage = lazy(() => import("./app/payment/paystack/return/page").then(m => ({ default: m.PaystackReturnPage })))
const PaystackSuccessPage = lazy(() => import("./app/payment/paystack/success/page").then(m => ({ default: m.PaystackSuccessPage })))
const PaystackFailedPage = lazy(() => import("./app/payment/paystack/failed/page").then(m => ({ default: m.PaystackFailedPage })))
const CashPendingPage = lazy(() => import("./app/payment/cash/pending/page").then(m => ({ default: m.CashPendingPage })))
const CashSuccessPage = lazy(() => import("./app/payment/cash/success/page").then(m => ({ default: m.CashSuccessPage })))
const CustomerProfileLayout = lazy(() => import("./app/customer/profile-settings/layout").then(m => ({ default: m.CustomerProfileLayout })))
const AccountSettingsPage = lazy(() => import("./app/customer/profile-settings/settings").then(m => ({ default: m.AccountSettingsPage })))
const CustomerClaimsPage = lazy(() => import("./app/customer/profile-settings/claims").then(m => ({ default: m.CustomerClaimsPage })))
const CustomerCoversPage = lazy(() => import("./app/customer/profile-settings/covers").then(m => ({ default: m.CustomerCoversPage })))
const CustomerPaymentHistoryPage = lazy(() => import("./app/customer/profile-settings/payment-history").then(m => ({ default: m.PaymentHistoryPage })))
const CustomerQuotationsPage = lazy(() => import("./app/customer/profile-settings/quotations").then(m => ({ default: m.CustomerQuotationsPage })))
const CustomerSingleCustomerCoversPage = lazy(() => import("./app/customer/profile-settings/[id]/cover[id]").then(m => ({ default: m.SingleCoverPage })))

// travel
const TravelLandingPage = lazy(() => import("./app/customer/travel/page").then(m => ({ default: m.TravelLandingPage })))
const TravelStepPage = lazy(() => import("./app/customer/travel/steppers/index").then(m => ({ default: m.TravelStepPage })))


// Auth pages
const AuthLayoutPage = lazy(() => import("./auth/layout"))
const SignInPage = lazy(() => import("./auth/components/signin-page"))
const SignupForm = lazy(() => import("./auth/components/signup-form").then(m => ({ default: m.SignupForm })))
const ForgotPasswordForm = lazy(() => import("./auth/components/forgot-password-form"))
const RequestVerificationForm = lazy(() => import("./auth/components/request-verification-form"))
const ResetPasswordForm = lazy(() => import("./auth/components/rest-password-form").then(m => ({ default: m.ResetPasswordForm })))
const OtpVerificationAuthForm = lazy(() => import("./auth/components/otp-verification-form").then(m => ({ default: m.OtpVerificationAuthForm })))



// Admin / Dashboard pages
const DashboardPage = lazy(() => import("./app/dashboard"))
const MembersPage = lazy(() => import("./app/members/page"))
const MemberDetailPage = lazy(() => import("./app/members/[id]/page"))
const MemberNewPage = lazy(() => import("./app/members/new/page"))
const SavingsPage = lazy(() => import("./app/savings/page"))
const SavingAccensureuntDetailPage = lazy(() => import("./app/savings/[id]/page"))
const SavingsProductsPage = lazy(() => import("./app/savings/products/page"))
const LoansPage = lazy(() => import("./app/loans/page"))
const LoanDetailPage = lazy(() => import("./app/loans/[id]/page"))
const LoanApplicationPage = lazy(() => import("./app/loans/apply/page"))
const LoanProductsPage = lazy(() => import("./app/loans/products/page"))
const TransactionsPage = lazy(() => import("./app/transactions/page"))
const ReportsPage = lazy(() => import("./app/reports/page"))
const StaffPage = lazy(() => import("./app/staff/page"))
const StaffDetailPage = lazy(() => import("./app/staff/[id]/page"))
const SettingsPage = lazy(() => import("./app/settings/page"))
const AccountProfilePage = lazy(() => import("./app/admin/account-profile/page").then(m => ({ default: m.AccountProfilePage })))
const OrganizationsPage = lazy(() => import("./app/admin/organizations/page"))
const OrganizationLocationsPage = lazy(() => import("./app/admin/organization-location/page"))
const OrganizationRolesPage = lazy(() => import("./app/admin/organization-roles/page"))
const OrganizationRolesDetailPage = lazy(() => import("./app/admin/organization-roles/[orgLocationSlug]/page"))
const OrganizationMembersPage = lazy(() => import("./app/admin/organization-members/page"))
const OrganizationMembersDetailPage = lazy(() => import("./app/admin/organization-members/[orgLocationId]/page"))
const GlobalRolesPage = lazy(() => import("./app/admin/system-roles/global/page"))
const SystemRolesPage = lazy(() => import("./app/admin/system-roles/system/page"))
const UsersPage = lazy(() => import("./app/admin/users/page").then(m => ({ default: m.UsersPage })))
const CreditWalletPage = lazy(() => import("./app/admin/credit/wallet/page").then(m => ({ default: m.CreditWalletPage })))
const CreditTransactionsPage = lazy(() => import("./app/admin/credit/transactions/page").then(m => ({ default: m.CreditTransactionsPage })))
const MotorCertificatesPage = lazy(() => import("./app/admin/motor-certificates/page").then(m => ({ default: m.MotorCertificatesPage })))
const DmvicStockPage = lazy(() => import("./app/admin/dmvic-stock/page").then(m => ({ default: m.DmvicStockPage })))
const DmvicStockPolicyNumbersPage = lazy(() =>
  import("./app/admin/dmvic-stock/policy-numbers/page").then(m => ({
    default: m.DmvicStockPolicyNumbersPage,
  })),
)
const DmvicStockSettingsPage = lazy(() =>
  import("./app/admin/dmvic-stock/settings/page").then(m => ({
    default: m.DmvicStockSettingsPage,
  })),
)
const DmvicStockDetailPage = lazy(() => import("./app/admin/dmvic-stock/[id]/page").then(m => ({ default: m.DmvicStockDetailPage })))
const CreditApprovalsPage = lazy(() => import("./app/admin/credit/approvals/page").then(m => ({ default: m.CreditApprovalsPage })))
const CreditPendingPage = lazy(() => import("./app/admin/credit/pending/page").then(m => ({ default: m.CreditPendingPage })))
const CreditPendingDetailPage = lazy(() => import("./app/admin/credit/pending/[invoiceId]/page").then(m => ({ default: m.CreditPendingDetailPage })))
const CreditSetupPoolPage = lazy(() => import("./app/admin/credit/setup/pool/page").then(m => ({ default: m.CreditSetupPoolPage })))
const CreditSetupUsersPage = lazy(() => import("./app/admin/credit/setup/users/page").then(m => ({ default: m.CreditSetupUsersPage })))
const CreditSettlementDetailPage = lazy(() => import("./app/admin/credit/settlements/[id]/page").then(m => ({ default: m.CreditSettlementDetailPage })))
const CreditAdjustmentsPage = lazy(() => import("./app/admin/credit/adjustments/page").then(m => ({ default: m.CreditAdjustmentsPage })))
const MotorProductPage = lazy(() => import("./app/admin/product/motor/motor-product/page").then(m => ({ default: m.MotorProductPage })))
const MotorCoverTypePage = lazy(() => import("./app/admin/product/motor/cover_types/page").then(m => ({ default: m.MotorCoverTypePage })))
const MotorCoveringPage = lazy(() => import("./app/admin/product/motor/motor-coving/page").then(m => ({ default: m.MotorCoveringPage })))
const VehicleClassesPage = lazy(() => import("./app/admin/product/motor/vehicle-clases/page").then(m => ({ default: m.VehicleClassesPage })))
const VehicleUsePage = lazy(() => import("./app/admin/product/motor/vehicle-use/page").then(m => ({ default: m.VehicleUsePage })))
const MotorAddonBenefitsPage = lazy(() => import("./app/admin/product/motor/motor-addon-benefits/page").then(m => ({ default: m.MotorAddonBenefitsPage })))
const MotorDetailedBenefitPage = lazy(() => import("./app/admin/product/motor/motor-detailed-benefit/page").then(m => ({ default: m.MotorDetailedBenefitPage })))
const MotorProductRatesPage = lazy(() => import("./app/admin/product/motor/motor-rates/page").then(m => ({ default: m.MotorProductRatesPage })))
const MotorRateBenefitsAdminPage = lazy(() =>
  import("./app/admin/product/motor/motor-rate-benefits/page").then(m => ({
    default: m.MotorRateBenefitsPage,
  }))
)
const TravelProductsPage = lazy(() =>
  import("./app/admin/product/travel/products/page").then(m => ({
    default: m.TravelProductsPage,
  }))
)
const TravelCoveragePage = lazy(() =>
  import("./app/admin/product/travel/coverage/page").then(m => ({
    default: m.TravelCoveragePage,
  }))
)
const TravelProductRatesPage = lazy(() =>
  import("./app/admin/product/travel/rates/page").then(m => ({
    default: m.TravelProductRatesPage,
  }))
)
const TravelBenefitSectionPage = lazy(() =>
  import("./app/admin/product/travel/benefit-section/page").then(m => ({
    default: m.TravelBenefitSectionPage,
  }))
)
const TravelBenefitCommonPage = lazy(() =>
  import("./app/admin/product/travel/benefit-common/page").then(m => ({
    default: m.TravelBenefitCommonPage,
  }))
)
const TravelReasonPage = lazy(() =>
  import("./app/admin/product/travel/reason/page").then(m => ({
    default: m.TravelReasonPage,
  }))
)
const TravelProductBenefitsPage = lazy(() =>
  import("./app/admin/product/travel/benefits/page").then(m => ({
    default: m.TravelProductBenefitsPage,
  }))
)
const MotorQuotationPage = lazy(() => import("./app/admin/quotations/motor/page").then(m => ({ default: m.MotorQuotationPage })))
const AdminMotorDuplicateQuotationPage = lazy(() =>
  import("./app/admin/quotations/motor/duplicate/page").then(m => ({
    default: m.AdminMotorDuplicateQuotationPage,
  }))
)
const AdminMotorQuotationResultsPage = lazy(() =>
  import("./app/admin/quotations/motor/results/page").then(m => ({
    default: m.AdminMotorQuotationResultsPage,
  }))
)
const AdminMotorQuotationPurchasePage = lazy(() =>
  import("./app/admin/quotations/motor/purchase/page").then(m => ({
    default: m.AdminMotorQuotationPurchasePage,
  }))
)
const AdminMotorQuotationFetchPage = lazy(() =>
  import("./app/admin/quotations/motor/fetch/page").then(m => ({
    default: m.AdminMotorQuotationFetchPage,
  }))
)
const AdminMotorRemindersPage = lazy(() =>
  import("./app/admin/quotations/motor/reminders/page").then(m => ({
    default: m.AdminMotorRemindersPage,
  }))
)
const AdminMotorQuotationDoublePage = lazy(() =>
  import("./app/admin/quotations/motor/double/page").then(m => ({
    default: m.AdminMotorQuotationDoublePage,
  }))
)
const TravelQuotationPage = lazy(() =>
  import("./app/admin/quotations/travel/page").then(m => ({
    default: m.TravelQuotationPage,
  }))
)
const AdminTravelQuotationResultsPage = lazy(() =>
  import("./app/admin/quotations/travel/results/page").then(m => ({
    default: m.AdminTravelQuotationResultsPage,
  }))
)
const AdminTravelQuotationPurchasePage = lazy(() =>
  import("./app/admin/quotations/travel/purchase/page").then(m => ({
    default: m.AdminTravelQuotationPurchasePage,
  }))
)
const AdminTravelQuotationFetchPage = lazy(() =>
  import("./app/admin/quotations/travel/fetch/page").then(m => ({
    default: m.AdminTravelQuotationFetchPage,
  }))
)

const OrganizationCustomersReportPage = lazy(() =>
  import("./app/admin/reports/customers/page").then(m => ({
    default: m.OrganizationCustomersReportPage,
  }))
)
const OrganizationMotorVehiclesReportPage = lazy(() =>
  import("./app/admin/reports/motor/vehicles/page").then(m => ({
    default: m.OrganizationMotorVehiclesReportPage,
  }))
)
const OrganizationMotorQuotationsReportPage = lazy(() =>
  import("./app/admin/reports/motor/quotations/page").then(m => ({
    default: m.OrganizationMotorQuotationsReportPage,
  }))
)
const OrganizationMotorCertificatesReportPage = lazy(() =>
  import("./app/admin/reports/motor/certificates/page").then(m => ({
    default: m.OrganizationMotorCertificatesReportPage,
  }))
)
const OrganizationTravelQuotationsReportPage = lazy(() =>
  import("./app/admin/reports/travel/quotations/page").then(m => ({
    default: m.OrganizationTravelQuotationsReportPage,
  }))
)
const QuotationReportsMotorPage = lazy(() =>
  import("./app/admin/reports/quotations/motor/page").then(m => ({
    default: m.QuotationReportsMotorPage,
  }))
)
const QuotationReportsTravelPage = lazy(() =>
  import("./app/admin/reports/quotations/travel/page").then(m => ({
    default: m.QuotationReportsTravelPage,
  }))
)
const InvoiceReportsMotorPage = lazy(() =>
  import("./app/admin/reports/invoices/motor/page").then(m => ({
    default: m.InvoiceReportsMotorPage,
  }))
)
const ReceiptReportsMotorPage = lazy(() =>
  import("./app/admin/reports/receipts/motor/page").then(m => ({
    default: m.ReceiptReportsMotorPage,
  }))
)
const FinanceParametersIndexPage = lazy(() => import("./app/admin/finance/parameters"))
const FinanceSettingsPage = lazy(() => import("./app/admin/finance/settings/page"))
const ClaimsDashboardPage = lazy(() => import("./app/admin/claims/dashboard/page").then(m => ({ default: m.ClaimsDashboardPage })))
const ClaimsMotorPage = lazy(() => import("./app/admin/claims/page").then(m => ({ default: m.ClaimsMotorPage })))
const ClaimsListPage = lazy(() => import("./app/admin/claims/list/page").then(m => ({ default: m.ClaimsListPage })))
const ClaimsNewPage = lazy(() => import("./app/admin/claims/new/page").then(m => ({ default: m.ClaimsNewPage })))
const ClaimsDetailPage = lazy(() => import("./app/admin/claims/[uuid]/page").then(m => ({ default: m.ClaimsDetailPage })))
const ClaimsSettingsPage = lazy(() => import("./app/admin/claims/settings/page").then(m => ({ default: m.ClaimsSettingsPage })))
const FinanceInvoicesPage = lazy(() => import("./app/admin/finance/invoices"))
const FinanceReceiptsPage = lazy(() => import("./app/admin/finance/receipts"))
const FinancePaymentsPage = lazy(() => import("./app/admin/finance/payments"))
const FinanceTransactionsPage = lazy(() =>
  import("./app/admin/finance/transactions/page").then(m => ({
    default: m.FinanceTransactionsPage,
  }))
)
const CurrenciesAvailablePage = lazy(() =>
  import("./app/admin/currencies/available/page").then(m => ({
    default: m.CurrenciesAvailablePage,
  }))
)
const CurrenciesActivityLogsPage = lazy(() =>
  import("./app/admin/currencies/activity-logs/page").then(m => ({
    default: m.CurrenciesActivityLogsPage,
  }))
)
const CurrenciesConfigurationPage = lazy(() =>
  import("./app/admin/currencies/configuration/page").then(m => ({
    default: m.CurrenciesConfigurationPage,
  }))
)

export const router = createBrowserRouter([
  {
    element: <SubdomainGuestGate />,
    children: [

      // Public
      {
        path: EROUTES.LANDING,
        element: (
          <PublicRoute>
            <S><Landingpage /></S>
          </PublicRoute>
        ),
      },
      {
        path: EROUTES.CONTACT_US,
        element:
          <S>
            <ContactUsPage />
          </S>,
      },
      {
        path: EROUTES.PRODUCT_LIST,
        element:
          <S>
            <ProductsListPage />
          </S>,
      },

      // START-USERGENERAL = TRUE
      // Motor / Customer
      {
        path: EPREFIX.CUSTOMER,
        element: (
          <CustomerPublicRoute>
            <S><MotorLandingPage /></S>
          </CustomerPublicRoute>
        ),
        children: [
          {
            path: EROUTES.MOTOR.slice(1),
            element: <S><StepPage /></S>,
          },
        ],
      },

      // travel
      {
        path: EPREFIX.CUSTOMER,
        element: (
          <CustomerPublicRoute>
            <S><TravelLandingPage /></S>
          </CustomerPublicRoute>
        ),
        children: [
          {
            path: EROUTES.TRAVEL.slice(1),
            element: <S><TravelStepPage /></S>,
          },
        ],
      },


      // My Covers / Customer Account - protected (authenticated only)
      {
        path: `${EPREFIX.CUSTOMER}${EROUTES.PROFILE}`,
        element: (
          <ProtectedRoute>
            <S><CustomerProfileLayout /></S>
          </ProtectedRoute>
        ),
        children: [
          {
            index: true,
            path: "my-covers",
            element: <S><CustomerCoversPage /></S>,
          },
          {
            path: "my-covers/:id",
            element: <S><CustomerSingleCustomerCoversPage /></S>,
          },
          {
            path: "payment-history",
            element: <S><CustomerPaymentHistoryPage /></S>,
          },
          {
            path: "my-quotations",
            element: <S><CustomerQuotationsPage /></S>,
          },
          {
            path: "my-claims",
            element: <S><CustomerClaimsPage /></S>,
          },
          {
            path: "account-settings",
            element: <S><AccountSettingsPage /></S>,
          },
        ],
      },

      // marine
      {
        path: EPREFIX.CUSTOMER,
        element: (
          <CustomerPublicRoute>
            <S><MarineLandingPage /></S>
          </CustomerPublicRoute>
        ),
        children: [
          {
            path: EROUTES.MARINE.slice(1),
            element: <S><MarineStepPage /></S>,
          },
        ],
      },

      {
        path: EROUTES.PESAPAL_RETURN,
        element: (
          <CustomerPublicRoute>
            <S><PesapalReturnPage /></S>
          </CustomerPublicRoute>
        ),
      },

      {
        path: EROUTES.PAYSTACK_RETURN,
        element: (
          <CustomerPublicRoute>
            <S><PaystackReturnPage /></S>
          </CustomerPublicRoute>
        ),
      },

      {
        path: "payment",
        element: (
          <CustomerPublicRoute>
            <S><PaymentLayout /></S>
          </CustomerPublicRoute>
        ),
        children: [
          {
            path: "mpesa/return",
            element:
              <S>
                <MpesaReturnPage />
              </S>
          },
          {
            path: "mpesa/success",
            element:
              <S>
                <MpesaSuccessPage />
              </S>
          },
          {
            path: "mpesa/failed",
            element:
              <S>
                <MpesaFailedPage />
              </S>
          },
          {
            path: "credit/return",
            element:
              <S>
                <CreditReturnPage />
              </S>
          },
          {
            path: "credit/success",
            element:
              <S>
                <CreditSuccessPage />
              </S>
          },
          {
            path: "credit/pending",
            element:
              <S>
                <PaymentCreditPendingPage />
              </S>
          },
          {
            path: "credit/failed",
            element:
              <S>
                <CreditFailedPage />
              </S>
          },
          {
            path: "paystack/return",
            element:
              <S>
                <PaystackReturnPage />
              </S>
          },
          {
            path: "paystack/success",
            element:
              <S>
                <PaystackSuccessPage />
              </S>
          },
          {
            path: "paystack/failed",
            element:
              <S>
                <PaystackFailedPage />
              </S>
          },
          {
            path: "cash/pending",
            element:
              <S>
                <CashPendingPage />
              </S>
          },
          {
            path: "cash/success",
            element:
              <S>
                <CashSuccessPage />
              </S>
          },
        ],
      },

      // END-USERGENERAL = TRUE

      // Auth
      {
        path: EPREFIX.AUTH,
        children: [
          {
            path: EROUTES.SIGNIN.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <SignInPage />
                </S>
              </PublicRoute>
            ),
          },
          {
            path: EROUTES.SIGNUP.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <AuthLayoutPage
                    title="Please sign up"
                    description="to purchase your cover">
                    <SignupForm />
                  </AuthLayoutPage>
                </S>
              </PublicRoute>
            ),
          },
          {
            path: EROUTES.FORGOT_PASSWORD.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <AuthLayoutPage
                    title="Forgot Password"
                    description="">
                    <ForgotPasswordForm />
                  </AuthLayoutPage>
                </S>
              </PublicRoute>
            ),
          },
          {
            path: EROUTES.REQUEST_VERIFICATION.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <AuthLayoutPage
                    title="Request Verification Code"
                    description="Enter your email to receive a new verification code.">
                    <RequestVerificationForm />
                  </AuthLayoutPage>
                </S>
              </PublicRoute>
            ),
          },
          {
            path: EROUTES.RESET_PASSWORD.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <AuthLayoutPage
                    title="Reset Password"
                    description="Enter your new password below.">
                    <ResetPasswordForm />
                  </AuthLayoutPage>
                </S>
              </PublicRoute>
            ),
          },
          {
            path: EROUTES.VERIFY_EMAIL.slice(1),
            element: (
              <PublicRoute>
                <S>
                  <AuthLayoutPage
                    title="Verify Your Account"
                    description="Verification code has been sent to your email. Please enter the code below to verify your account.">
                    <OtpVerificationAuthForm />
                  </AuthLayoutPage>
                </S>
              </PublicRoute>
            ),
          }
        ],
      },
      // START-USERGENERAL = FALSE
      // Admin - Dashboard & Nested Routes
      {
        path: EROUTES.DASHBOARD,
        element: (
          <ProtectedRoute requireGeneral={false}>
            <Layout />
          </ProtectedRoute>
        ),
        children: [
          {
            index: true,
            element: <S><DashboardPage /></S>,
          },
          // Members / Policyholders
          {
            path: "members",
            element: (
              <S>
                <AdminModulePage module={MODULES.POLICY}>
                  <MembersPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "members/new",
            element: (
              <S>
                <AdminModulePage module={MODULES.POLICY}>
                  <MemberNewPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "members/:id",
            element: (
              <S>
                <AdminModulePage module={MODULES.POLICY}>
                  <MemberDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Savings / Premiums & Claims
          {
            path: "savings",
            element: (
              <S>
                <AdminModulePage module={MODULES.ACCOUNT}>
                  <SavingsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "savings/products",
            element: (
              <S>
                <AdminModulePage module={MODULES.ACCOUNT}>
                  <SavingsProductsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "savings/:id",
            element: (
              <S>
                <AdminModulePage module={MODULES.ACCOUNT}>
                  <SavingAccensureuntDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Loans / Policies
          {
            path: "loans",
            element: (
              <S>
                <AdminModulePage 
                modules={[...PURCHASE_MOTOR_MODULES]}>
                  <LoansPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "loans/apply",
            element: (
              <S>
                <AdminModulePage 
                modules={[...PURCHASE_MOTOR_MODULES]}>
                  <LoanApplicationPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "loans/products",
            element: (
              <S>
                <AdminModulePage 
                modules={[...PURCHASE_MOTOR_MODULES]}>
                  <LoanProductsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "loans/:id",
            element: (
              <S>
                <AdminModulePage 
                modules={[...PURCHASE_MOTOR_MODULES]}>
                  <LoanDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Transactions / Payments
          {
            path: "transactions",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.ACCOUNT}>
                  <TransactionsPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Reports / Insights
          {
            path: "reports",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.RBAC}>
                  <ReportsPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Staff / Agents
          {
            path: "staff",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.ROLE}>
                  <StaffPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "staff/:id",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.ROLE}>
                  <StaffDetailPage />
                </AdminModulePage>
              </S>
            ),
          },

          // quotations - motor
          {
            path: "quotations/motor-quotations",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR}
                permission="quotation-motor.advance"
                productLine="Motor">
                  <MotorQuotationPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/motor-quotations/duplicate",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR}
                permission="quotation-motor.advance"
                productLine="Motor">
                  <AdminMotorDuplicateQuotationPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/motor-quotations/results",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR}
                permission="quotation-motor.advance"
                productLine="Motor">
                  <AdminMotorQuotationResultsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/motor-quotations/purchase",
            element: (
              <S>
                <AdminModulePage
                modules={[...QUOTATION_MOTOR_MODULES, ...PURCHASE_MOTOR_MODULES]}
                productLine="Motor">
                  <AdminMotorQuotationPurchasePage />
                </AdminModulePage>
              </S>
            ),
          },
          // Payment outcomes - reuse public page components inside admin Layout
          {
            path: "payment/mpesa/return",
            element: <S><MpesaReturnPage /></S>,
          },
          {
            path: "payment/mpesa/success",
            element: <S><MpesaSuccessPage /></S>,
          },
          {
            path: "payment/mpesa/failed",
            element: <S><MpesaFailedPage /></S>,
          },
          {
            path: "payment/credit/return",
            element: <S><CreditReturnPage /></S>,
          },
          {
            path: "payment/credit/success",
            element: <S><CreditSuccessPage /></S>,
          },
          {
            path: "payment/credit/pending",
            element: <S><PaymentCreditPendingPage /></S>,
          },
          {
            path: "payment/credit/failed",
            element: <S><CreditFailedPage /></S>,
          },
          {
            path: "payment/paystack/return",
            element: <S><PaystackReturnPage /></S>,
          },
          {
            path: "payment/paystack/success",
            element: <S><PaystackSuccessPage /></S>,
          },
          {
            path: "payment/paystack/failed",
            element: <S><PaystackFailedPage /></S>,
          },
          {
            path: "payment/cash/pending",
            element: <S><CashPendingPage /></S>,
          },
          {
            path: "payment/cash/success",
            element: <S><CashSuccessPage /></S>,
          },
          {
            path: "quotations/motor-quotations/fetch",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR}
                permission="quotation-motor.read"
                productLine="Motor">
                  <AdminMotorQuotationFetchPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/motor-quotations/reminders",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR}
                permission="quotation-motor.read"
                productLine="Motor">
                  <AdminMotorRemindersPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/motor-quotations/double",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.QUOTATION_MOTOR_ALTERNATIVE}
                permission="quotation-motor-alternative.advance"
                productLine="Motor">
                  <AdminMotorQuotationDoublePage />
                </AdminModulePage>
              </S>
            ),
          },
          // quotations - travel (New → Results → Purchase)
          {
            path: "quotations/travel-quotations",
            element: (
              <S>
                <AdminModulePage module={MODULES.QUOTATION_TRAVEL} productLine="Travel">
                  <TravelQuotationPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/travel-quotations/results",
            element: (
              <S>
                <AdminModulePage module={MODULES.QUOTATION_TRAVEL} productLine="Travel">
                  <AdminTravelQuotationResultsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/travel-quotations/purchase",
            element: (
              <S>
                <AdminModulePage module={MODULES.QUOTATION_TRAVEL} productLine="Travel">
                  <AdminTravelQuotationPurchasePage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "quotations/travel-quotations/fetch",
            element: (
              <S>
                <AdminModulePage module={MODULES.QUOTATION_TRAVEL} productLine="Travel">
                  <AdminTravelQuotationFetchPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/customers",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_CUSTOMER}
                  permission="report-customer.menu">
                  <OrganizationCustomersReportPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/motor/vehicles",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_ORG_MOTOR_VEHICLE}
                  permission="report-org-motor-vehicle.menu"
                  productLine="Motor">
                  <OrganizationMotorVehiclesReportPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/motor/quotations",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_ORG_MOTOR_QUOTATION}
                  permission="report-org-motor-quotation.menu"
                  productLine="Motor">
                  <OrganizationMotorQuotationsReportPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/motor/certificates",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_ORG_MOTOR_CERTIFICATE}
                  permission="report-org-motor-certificate.menu"
                  productLine="Motor">
                  <OrganizationMotorCertificatesReportPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/travel/quotations",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_ORG_TRAVEL_QUOTATION}
                  permission="report-org-travel-quotation.menu"
                  productLine="Travel">
                  <OrganizationTravelQuotationsReportPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/quotations/motor",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_MOTOR_QUOTATION}
                  permission="report-motor-quotation.menu"
                  productLine="Motor">
                  <QuotationReportsMotorPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/quotations/travel",
            element: (
              <S>
                <AdminModulePage
                  modules={[MODULES.QUOTATION_TRAVEL, MODULES.REPORT_MOTOR_QUOTATION]}
                  productLine="Travel">
                  <QuotationReportsTravelPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/invoices/motor",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_MOTOR_INVOICE}
                  productLine="Motor">
                  <InvoiceReportsMotorPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "reports/receipts/motor",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.REPORT_MOTOR_RECEIPT}
                  productLine="Motor">
                  <ReceiptReportsMotorPage />
                </AdminModulePage>
              </S>
            ),
          },
          // products - motor
          {
            path: "products/motor",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.PRODUCT_MOTOR}
                  permission="product-motor.menu"
                  productLine="Motor">
                  <MotorProductPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor-rates/:slung",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.PRODUCT_MOTOR}
                  permission="product-motor.menu"
                  productLine="Motor">
                  <MotorProductRatesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor-rate-benefits/:rateId",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.PRODUCT_MOTOR}
                  permission="product-motor.menu"
                  productLine="Motor">
                  <MotorRateBenefitsAdminPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/cover-types",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_COVER_TYPE}
                  permission="motor-cover-type.menu"
                  productLine="Motor">
                  <MotorCoverTypePage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/covering",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_COVER_COVERING}
                  permission="motor-cover-covering.menu"
                  productLine="Motor">
                  <MotorCoveringPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/vehicle-classes",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_VEHICLE_CLASS}
                  permission="motor-vehicle-class.menu"
                  productLine="Motor">
                  <VehicleClassesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/vehicle-use",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_VEHICLE_USE}
                  permission="motor-vehicle-use.menu"
                  productLine="Motor">
                  <VehicleUsePage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/add-on-benefits",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_ADDON_BENEFIT}
                  permission="motor-addon-benefit.menu"
                  productLine="Motor">
                  <MotorAddonBenefitsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/motor/detailed-benefits",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.MOTOR_DETAIL_BENEFIT}
                  permission="motor-detail-benefit.menu"
                  productLine="Motor">
                  <MotorDetailedBenefitPage />
                </AdminModulePage>
              </S>
            ),
          },

          // products - travel (placeholders until screens are built)
          {
            path: "products/travel",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelProductsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel/coverage",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelCoveragePage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel/benefit-section",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelBenefitSectionPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel/benefit-common",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelBenefitCommonPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel/reason",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelReasonPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel-rates/:productId",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelProductRatesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "products/travel-benefits/:productId",
            element: (
              <S>
                <AdminModulePage productLine="Travel">
                  <TravelProductBenefitsPage />
                </AdminModulePage>
              </S>
            ),
          },

          // Finance
          {
            path: "finance",
            element: <Navigate to={EROUTES.FINANCE_PARAMETERS} replace />,
          },
          {
            path: "finance/parameters",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.FINANCE_PARAMETER}
                permission="finance-parameter.menu">
                  <FinanceParametersIndexPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "finance/settings",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.FINANCE_SETTINGS}
                permission="finance-settings.menu">
                  <FinanceSettingsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.list"
                  productLine="Motor">
                  <ClaimsDashboardPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims/register",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.create"
                  productLine="Motor">
                  <ClaimsMotorPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims/list",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.list"
                  productLine="Motor">
                  <ClaimsListPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims/new",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.create"
                  productLine="Motor">
                  <ClaimsNewPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims/settings",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.settings"
                  productLine="Motor">
                  <ClaimsSettingsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "claims/:uuid",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.CLAIMS}
                  permission="claims.read"
                  productLine="Motor">
                  <ClaimsDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "finance/invoices",
            element: (
              <S>
                <AdminModulePage
                modules={[MODULES.INVOICE, MODULES.REPORT_MOTOR_INVOICE]}
                permission="invoice.menu">
                  <FinanceInvoicesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "finance/receipts",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.REPORT_MOTOR_RECEIPT}
                permission="report-motor-receipt.menu">
                  <FinanceReceiptsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "finance/payments",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.INVOICE}
                  permission="invoice.payments">
                  <FinancePaymentsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "finance/transactions",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.INVOICE}
                  permission="invoice.transactions">
                  <FinanceTransactionsPage />
                </AdminModulePage>
              </S>
            ),
          },

          // ATU Multi Currency
          {
            path: "currencies",
            element: <Navigate to={EROUTES.CURRENCIES_AVAILABLE} replace />,
          },
          {
            path: "currencies/available",
            element: (
              <S>
                <AdminModulePage module={MODULES.ATU_MULTICURRENCY_CURRENCY} requireSuperAdmin>
                  <CurrenciesAvailablePage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "currencies/activity-logs",
            element: (
              <S>
                <AdminModulePage module={MODULES.ATU_MULTICURRENCY_LOG} requireSuperAdmin>
                  <CurrenciesActivityLogsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "currencies/configuration",
            element: (
              <S>
                <AdminModulePage module={MODULES.ATU_MULTICURRENCY_SETTINGS} requireSuperAdmin>
                  <CurrenciesConfigurationPage />
                </AdminModulePage>
              </S>
            ),
          },

          // Organizations
          {
            path: "organization",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.ORGANIZATION}
                requireSuperAdmin>
                  <OrganizationsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "organization-location",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.ORGANIZATION_LOCATION}
                requireSuperAdmin>
                  <OrganizationLocationsPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Organization Roles
          {
            path: "organization-roles",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.ROLE}
                  permission="role.menu">
                  <OrganizationRolesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "organization-roles/:orgLocationSlug",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.ROLE}
                permission="role.menu">
                  <OrganizationRolesDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Organization Members (location staff users)
          {
            path: "organization-members",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.ORGANIZATION_LOCATION_USER}
                permission="organization-location-user.menu">
                  <OrganizationMembersPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "organization-members/:orgLocationId",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.ORGANIZATION_LOCATION_USER}
                permission="organization-location-user.menu">
                  <OrganizationMembersDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Global / System roles (RBAC admin)
          {
            path: "global-roles",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.RBAC}
                requireSuperAdmin>
                  <GlobalRolesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "system-roles",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.RBAC}
                requireSuperAdmin>
                  <SystemRolesPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Users
          {
            path: "users",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.USER}
                requireSuperAdmin>
                  <UsersPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Settings
          {
            path: "settings",
            element: (
              <S>
                <AdminModulePage 
                modules={[MODULES.SETTINGS_RBAC]}
                requireSuperAdmin>
                  <SettingsPage />
                </AdminModulePage>
              </S>
            ),
          },
          // Account Profile - any logged-in admin (no module guard)
          {
            path: "account-profile",
            element: (
              <S>
                <AccountProfilePage />
              </S>
            ),
          },
          // Credit & Finance
          {
            path: "credit/wallet",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.mine">
                  <CreditWalletPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/transactions",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.FINANCE_CONTROL}
                permissions={[
                  'finance-control.transactions',
                  'finance-control.action',
                ]}>
                  <CreditTransactionsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "motor-certificates",
            element: (
              <S>
                <AdminModulePage
                  module={MODULES.DMVIC_CERTIFICATE}
                  permission="dmvic-certificate.menu"
                  productLine="Motor">
                  <MotorCertificatesPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "dmvic-stock",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.DMVIC_STOCK}
                permission="dmvic-stock.list">
                  <DmvicStockPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            // Must be registered before dmvic-stock/:id so "policy-numbers" is not captured as an id.
            path: "dmvic-stock/policy-numbers",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.DMVIC_STOCK}
                permission="dmvic-stock.policies">
                  <DmvicStockPolicyNumbersPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            // Must be registered before dmvic-stock/:id so "settings" is not captured as an id.
            path: "dmvic-stock/settings",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.DMVIC_STOCK}
                permission="dmvic-stock.settings">
                  <DmvicStockSettingsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "dmvic-stock/:id",
            element: (
              <S>
                <AdminModulePage
                module={MODULES.DMVIC_STOCK}
                permission="dmvic-stock.read">
                  <DmvicStockDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/approvals",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.approve">
                  <CreditApprovalsPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/pending",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.mine">
                  <CreditPendingPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/pending/:invoiceId",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.mine">
                  <CreditPendingDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/setup",
            element: <Navigate to={EROUTES.CREDIT_SETUP_POOL} replace />,
          },
          {
            path: "credit/setup/pool",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.update">
                  <CreditSetupPoolPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/setup/users",
            element: (
              <S>
                <AdminModulePage 
                module={MODULES.FINANCE_CONTROL} 
                permission="finance-control.list">
                  <CreditSetupUsersPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/settlements/:id",
            element: (
              <S>
                <AdminModulePage module={MODULES.FINANCE_CONTROL} permission="finance-control.read">
                  <CreditSettlementDetailPage />
                </AdminModulePage>
              </S>
            ),
          },
          {
            path: "credit/adjustments",
            element: (
              <S>
                <AdminModulePage module={MODULES.FINANCE_CONTROL} permission="finance-control.adjust">
                  <CreditAdjustmentsPage />
                </AdminModulePage>
              </S>
            ),
          },
        ],
      },
      // END-USERGENERAL = FALSE

      // Fallback
      {
        path: "*",
        element: <Navigate to={EROUTES.LANDING} replace />,
      },
    ],
  },
])
