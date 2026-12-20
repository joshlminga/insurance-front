import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import apiClient from "@/lib/api-client"
import { IDTYPES } from "@/utils/constatnts"
import { extractErrorMessage } from "@/utils/helpers"
import { ShowToast } from "@/utils/utils"
import React from "react"
import {
  buildProfileKycFormData,
  normalizeProfileKyc,
  PROFILE_KYC_URL,
  type ProfileKyc,
} from "./profile-kyc"

const inputClassName = "w-full h-10 rounded-[5px] border border-[#ADABAB] bg-background px-3 text-sm"

/**
 * KRA PIN and ID saved on the profile. Purchase KYC prefills from here, and Acentria Finance uses it as
 * the insured identity, so this is where a customer's PIN / ID is changed.
 */
export function ProfileKycCard() {
  const [saved, setSaved] = React.useState<ProfileKyc | null>(null)
  const [taxPin, setTaxPin] = React.useState("")
  const [idType, setIdType] = React.useState("")
  const [idNumber, setIdNumber] = React.useState("")
  const [taxCertificate, setTaxCertificate] = React.useState<File | null>(null)
  const [idDocument, setIdDocument] = React.useState<File | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const apply = React.useCallback((kyc: ProfileKyc) => {
    setSaved(kyc)
    setTaxPin(kyc.tax_pin ?? "")
    setIdType(kyc.id_type ?? "")
    setIdNumber(kyc.id_number ?? "")
    setTaxCertificate(null)
    setIdDocument(null)
  }, [])

  React.useEffect(() => {
    let cancelled = false
    apiClient
      .get(PROFILE_KYC_URL)
      .then((response) => {
        if (!cancelled) apply(normalizeProfileKyc(response.data))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [apply])

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      const response = await apiClient.post(
        PROFILE_KYC_URL,
        buildProfileKycFormData({ tax_pin: taxPin, id_type: idType, id_number: idNumber, tax_certificate: taxCertificate, id_document: idDocument }),
        { headers: { "Content-Type": "multipart/form-data" } },
      )
      apply(normalizeProfileKyc(response.data))
      ShowToast.success((response.data as { message?: string })?.message || "KYC updated.")
    } catch (error) {
      ShowToast.error(extractErrorMessage(error) || "Could not update KYC.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card className="shadow-none">
      <CardHeader className="pb-3">
        <CardTitle>KYC</CardTitle>
        <CardDescription>
          KRA PIN and ID used to prefill purchases and as your identity in Acentria Finance.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">KRA PIN</span>
              <input className={inputClassName} value={taxPin} onChange={(event) => setTaxPin(event.target.value)} placeholder="e.g. A020828302W" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">ID type</span>
              <select className={inputClassName} value={idType} onChange={(event) => setIdType(event.target.value)}>
                <option value="">Select ID type</option>
                {IDTYPES.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">ID number</span>
              <input className={inputClassName} value={idNumber} onChange={(event) => setIdNumber(event.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">
                KRA PIN certificate{saved?.tax_pin_certificate ? " (saved copy on file)" : ""}
              </span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="text-sm" onChange={(event) => setTaxCertificate(event.target.files?.[0] ?? null)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">
                ID document{saved?.id_certificate ? " (saved copy on file)" : ""}
              </span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="text-sm" onChange={(event) => setIdDocument(event.target.files?.[0] ?? null)} />
            </label>
          </div>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving…" : "Update KYC"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
