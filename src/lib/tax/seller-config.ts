export const DEFAULT_COMPANY_NAME = "Dropply Enterprises";
export const DEFAULT_COMPANY_LEGAL_NAME = "DROPPLY ENTERPRISES";
export const DEFAULT_COMPANY_GST = "06ELJPG1958P1Z5";
export const DEFAULT_COMPANY_ADDRESS =
  "Khadda Colony, Garhi Road, Old Hamida, Yamuna Nagar, Haryana, 135001";
export const DEFAULT_COMPANY_PHONE = "+91 72067 94749";
export const DEFAULT_COMPANY_WHATSAPP = "917206794749";
export const DEFAULT_COMPANY_EMAIL = "info@dropply.in";
export const DEFAULT_ACCOUNTS_EMAIL = "accounts@dropply.in";
export const DEFAULT_COMPANY_WEBSITE = "https://dropply.in";
export const DEFAULT_CDN_URL = "https://cdn.dropply.in";
export const DEFAULT_SELLER_STATE = "Haryana";
export const DEFAULT_SELLER_STATE_CODE = "06";

export interface SellerCompanyInfo {
  legalName: string;
  displayName: string;
  gstin: string;
  address: string;
  stateName: string;
  stateCode: string;
  phone: string;
  whatsapp: string;
  email: string;
  accountsEmail: string;
  website: string;
  cdnUrl: string;
}

export function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_COMPANY_WEBSITE;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/**
 * Resolves company & GST Tax Invoice seller metadata from environment vars
 * (`COMPANY_GST`, `NEXT_PUBLIC_COMPANY_*`, `SELLER_STATE*`) with Dropply
 * Enterprises (Yamuna Nagar, Haryana 06) fallbacks.
 */
export function getCompanySellerInfo(): SellerCompanyInfo {
  const legalName =
    process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME?.trim() ||
    process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() ||
    DEFAULT_COMPANY_LEGAL_NAME;
  const displayName =
    process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() || DEFAULT_COMPANY_NAME;
  const gstin =
    process.env.COMPANY_GST?.trim() ||
    process.env.NEXT_PUBLIC_COMPANY_GST?.trim() ||
    process.env.NEXT_PUBLIC_COMPANY_GSTIN?.trim() ||
    DEFAULT_COMPANY_GST;
  const address =
    process.env.NEXT_PUBLIC_COMPANY_ADDRESS?.trim() || DEFAULT_COMPANY_ADDRESS;
  const stateName = process.env.SELLER_STATE?.trim() || DEFAULT_SELLER_STATE;
  const stateCode =
    process.env.SELLER_STATE_CODE?.trim() ||
    (/^\d{2}/.test(gstin) ? gstin.slice(0, 2) : DEFAULT_SELLER_STATE_CODE);
  const phone =
    process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || DEFAULT_COMPANY_PHONE;
  const whatsapp =
    process.env.NEXT_PUBLIC_COMPANY_WHATSAPP?.trim() || DEFAULT_COMPANY_WHATSAPP;
  const email =
    process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || DEFAULT_COMPANY_EMAIL;
  const accountsEmail =
    process.env.ACCOUNTS_EMAIL?.trim() || DEFAULT_ACCOUNTS_EMAIL;
  const website = normalizeWebsiteUrl(
    process.env.NEXT_PUBLIC_COMPANY_WEBSITE?.trim() || DEFAULT_COMPANY_WEBSITE
  );
  const cdnUrl = normalizeWebsiteUrl(
    process.env.R2_PUBLIC_URL?.trim() || DEFAULT_CDN_URL
  );

  return {
    legalName,
    displayName,
    gstin,
    address,
    stateName,
    stateCode,
    phone,
    whatsapp,
    email,
    accountsEmail,
    website,
    cdnUrl,
  };
}
