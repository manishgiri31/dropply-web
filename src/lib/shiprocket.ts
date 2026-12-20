import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { roundToPaise } from "@/lib/pricing/round";
import { safeRedisDel, safeRedisGet, safeRedisSet } from "@/lib/redis";

const DEFAULT_API_URL = "https://apiv2.shiprocket.in/v1/external";
const DEFAULT_PICKUP_PINCODE = "135001";
const REQUEST_TIMEOUT_MS = 15000;
const TOKEN_TTL_SECONDS = 9 * 24 * 60 * 60; // 9 days (under Shiprocket's 10-day validity)
const TOKEN_REDIS_KEY = "shiprocket:auth:token";

export class ShiprocketConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ShiprocketConfigError";
  }
}

export class ShiprocketApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "ShiprocketApiError";
  }
}

function getApiBase(): string {
  return (process.env.SHIPROCKET_API_URL?.trim() || DEFAULT_API_URL).replace(/\/$/, "");
}

function isPlaceholder(value: string | undefined): boolean {
  return !value || /^your_|^replace_with|_here$/i.test(value.trim());
}

export function getDefaultPickupLocation(): string {
  return process.env.SHIPROCKET_PICKUP_LOCATION?.trim() || "warehouse";
}

export function getDefaultPickupPincode(): string {
  return process.env.SHIPROCKET_ORIGIN_PINCODE?.trim() || DEFAULT_PICKUP_PINCODE;
}

export function isShiprocketConfigured(): boolean {
  return (
    !isPlaceholder(process.env.SHIPROCKET_EMAIL) &&
    !isPlaceholder(process.env.SHIPROCKET_PASSWORD)
  );
}

function assertConfigured(): { email: string; password: string } {
  const email = process.env.SHIPROCKET_EMAIL?.trim();
  const password = process.env.SHIPROCKET_PASSWORD;

  const missing = [
    isPlaceholder(email) && "SHIPROCKET_EMAIL",
    isPlaceholder(password) && "SHIPROCKET_PASSWORD",
  ].filter(Boolean);

  if (missing.length > 0) {
    throw new ShiprocketConfigError(
      `Shiprocket is not configured — missing: ${missing.join(", ")}`
    );
  }

  return { email: email!, password: password! };
}

// In-memory cache + single-flight login deduplication (safe when Redis is offline)
let cachedToken: { token: string; expiresAt: number } | null = null;
let inFlightLogin: Promise<string> | null = null;

async function loginToShiprocket(): Promise<string> {
  const { email, password } = assertConfigured();

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    throw new ShiprocketApiError(
      `Shiprocket login failed: ${err instanceof Error ? err.message : "network error"}`
    );
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data?.message === "string") message = data.message;
    } catch {
      // Keep generic HTTP error
    }
    logger.error("[Shiprocket] Login failed", { status: res.status, message });
    throw new ShiprocketApiError(`Shiprocket login failed: ${message}`, res.status);
  }

  const data = (await res.json().catch(() => null)) as { token?: string } | null;
  if (!data?.token) {
    throw new ShiprocketApiError("Shiprocket login response did not include a token");
  }

  cachedToken = {
    token: data.token,
    expiresAt: Date.now() + TOKEN_TTL_SECONDS * 1000,
  };
  await safeRedisSet(TOKEN_REDIS_KEY, data.token, TOKEN_TTL_SECONDS);

  return data.token;
}

/**
 * Returns a cached Shiprocket Bearer token. Checks in-memory cache first,
 * then optional Redis (gracefully ignored if offline), then performs a
 * single-flight login via `POST /v1/external/auth/login`.
 */
export async function getShiprocketToken(): Promise<string> {
  assertConfigured();

  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }

  const redisToken = await safeRedisGet(TOKEN_REDIS_KEY);
  if (redisToken) {
    cachedToken = {
      token: redisToken,
      expiresAt: Date.now() + TOKEN_TTL_SECONDS * 1000,
    };
    return redisToken;
  }

  if (inFlightLogin) return inFlightLogin;

  inFlightLogin = loginToShiprocket();
  try {
    return await inFlightLogin;
  } finally {
    inFlightLogin = null;
  }
}

export async function invalidateShiprocketToken(): Promise<void> {
  cachedToken = null;
  await safeRedisDel(TOKEN_REDIS_KEY);
}

/**
 * Authenticated Shiprocket API fetch with automatic one-time 401 token refresh.
 */
export async function shiprocketFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const exec = async (token: string) =>
    fetch(`${getApiBase()}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  let token = await getShiprocketToken();
  let res = await exec(token);

  if (res.status === 401) {
    await invalidateShiprocketToken();
    token = await getShiprocketToken();
    res = await exec(token);
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data?.message === "string") message = data.message;
    } catch {
      // Keep status message
    }
    throw new ShiprocketApiError(`Shiprocket error on ${path}: ${message}`, res.status);
  }

  return (await res.json()) as T;
}

// ============================================================================
// WEIGHT HELPERS
// ============================================================================

export interface CartonWeightItem {
  weightGrams: number;
  lengthCm?: number | null;
  breadthCm?: number | null;
  heightCm?: number | null;
  packsQty: number;
}

export function itemChargeableWeightKg(item: CartonWeightItem): number {
  const deadKg = Math.max(0.05, item.weightGrams / 1000);
  const l = item.lengthCm && item.lengthCm > 0 ? item.lengthCm : 20;
  const b = item.breadthCm && item.breadthCm > 0 ? item.breadthCm : 15;
  const h = item.heightCm && item.heightCm > 0 ? item.heightCm : 10;
  const volumetricKg = (l * b * h) / 5000;
  return roundToPaise(Math.max(deadKg, volumetricKg) * Math.max(1, item.packsQty));
}

export function calculateCartonsWeightKg(items: CartonWeightItem[]): number {
  if (items.length === 0) return 0.5;
  const total = items.reduce((sum, it) => sum + itemChargeableWeightKg(it), 0);
  return roundToPaise(Math.max(0.5, total));
}

// ============================================================================
// SERVICEABILITY & RATE CHECK (135001 default pickup pincode)
// ============================================================================

export interface ServiceabilityResult {
  serviceable: boolean;
  pincode: string;
  pickupPincode: string;
  codAvailable: boolean;
  estimatedDays: number | null;
  cheapestRate: number | null;
  courierName: string | null;
  couriers: Array<{
    courierId: number;
    name: string;
    rate: number;
    etd: string;
    estimatedDeliveryDays: string;
    cod: boolean;
  }>;
  source: "shiprocket" | "fallback";
  error?: string;
}

interface ShiprocketServiceabilityApiResponse {
  data?: {
    available_courier_companies?: Array<{
      courier_company_id: number;
      courier_name: string;
      rate: number;
      etd?: string;
      estimated_delivery_days?: string;
      cod?: number;
    }>;
  };
}

export async function checkServiceability(
  deliveryPincode: string,
  options?: {
    pickupPincode?: string;
    weightKg?: number;
    cod?: boolean;
  }
): Promise<ServiceabilityResult> {
  const pincode = deliveryPincode.replace(/\D/g, "");
  const pickupPincode = options?.pickupPincode?.replace(/\D/g, "") || getDefaultPickupPincode();
  const weightKg = Math.max(0.5, options?.weightKg ?? 0.5);
  const codFlag = options?.cod ? 1 : 0;

  if (!/^\d{6}$/.test(pincode)) {
    return {
      serviceable: false,
      pincode,
      pickupPincode,
      codAvailable: false,
      estimatedDays: null,
      cheapestRate: null,
      courierName: null,
      couriers: [],
      source: "fallback",
      error: "Invalid 6-digit pincode",
    };
  }

  if (!isShiprocketConfigured()) {
    return {
      serviceable: true,
      pincode,
      pickupPincode,
      codAvailable: true,
      estimatedDays: 5,
      cheapestRate: roundToPaise(85 + Math.max(0, weightKg - 0.5) * 45),
      courierName: "Standard Surface",
      couriers: [],
      source: "fallback",
    };
  }

  try {
    const query = new URLSearchParams({
      pickup_postcode: pickupPincode,
      delivery_postcode: pincode,
      cod: String(codFlag),
      weight: weightKg.toFixed(2),
    });

    const data = await shiprocketFetch<ShiprocketServiceabilityApiResponse>(
      `/courier/serviceability/?${query.toString()}`
    );

    const companies = data?.data?.available_courier_companies ?? [];
    if (companies.length === 0) {
      return {
        serviceable: false,
        pincode,
        pickupPincode,
        codAvailable: false,
        estimatedDays: null,
        cheapestRate: null,
        courierName: null,
        couriers: [],
        source: "shiprocket",
        error: "No courier service available for this pincode",
      };
    }

    const sorted = [...companies].sort((a, b) => Number(a.rate) - Number(b.rate));
    const best = sorted[0];

    return {
      serviceable: true,
      pincode,
      pickupPincode,
      codAvailable: companies.some((c) => Number(c.cod) === 1),
      estimatedDays: best.estimated_delivery_days ? Number(best.estimated_delivery_days) : null,
      cheapestRate: roundToPaise(Number(best.rate)),
      courierName: best.courier_name,
      couriers: sorted.slice(0, 6).map((c) => ({
        courierId: c.courier_company_id,
        name: c.courier_name,
        rate: roundToPaise(Number(c.rate)),
        etd: c.etd || "",
        estimatedDeliveryDays: c.estimated_delivery_days || "",
        cod: Number(c.cod) === 1,
      })),
      source: "shiprocket",
    };
  } catch (err) {
    logger.error("[Shiprocket] Serviceability lookup failed", {
      pincode,
      error: err instanceof Error ? err.message : String(err),
    });
    return {
      serviceable: false,
      pincode,
      pickupPincode,
      codAvailable: false,
      estimatedDays: null,
      cheapestRate: null,
      courierName: null,
      couriers: [],
      source: "shiprocket",
      error: err instanceof Error ? err.message : "Serviceability check failed",
    };
  }
}

export const isServiceable = async (pincode: string) =>
  (await checkServiceability(pincode)).serviceable;

export async function calculateShippingRate(params: {
  originPincode?: string;
  destinationPincode: string;
  weightKg: number;
  paymentMode?: "Prepaid" | "COD";
  placeOfSupply?: string;
}): Promise<{ shippingCost: number; source: string; courierName: string | null }> {
  const result = await checkServiceability(params.destinationPincode, {
    pickupPincode: params.originPincode || getDefaultPickupPincode(),
    weightKg: params.weightKg,
    cod: params.paymentMode === "COD",
  });

  if (result.cheapestRate !== null && result.cheapestRate > 0) {
    return {
      shippingCost: result.cheapestRate,
      source: result.source,
      courierName: result.courierName,
    };
  }

  // Fallback slab rate when carrier API is unreachable
  const fallbackCost = roundToPaise(90 + Math.max(0, params.weightKg - 0.5) * 48);
  return {
    shippingCost: fallbackCost,
    source: "fallback",
    courierName: "Standard Surface",
  };
}

// ============================================================================
// CREATE ORDER (dynamic pickupLocation param, default "warehouse")
// ============================================================================

export interface ShiprocketOrderItemInput {
  name: string;
  sku: string;
  units: number;
  selling_price: number;
  hsn?: string;
  tax?: number;
}

export interface CreateShiprocketOrderParams {
  orderId: string;
  orderDate?: string;
  pickupLocation?: string;
  billingCustomerName: string;
  billingLastName?: string;
  billingAddress: string;
  billingCity: string;
  billingPincode: string;
  billingState: string;
  billingEmail: string;
  billingPhone: string;
  paymentMethod: "Prepaid" | "COD";
  subTotal: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  weightKg: number;
  orderItems: ShiprocketOrderItemInput[];
  comment?: string;
}

export interface CreateShiprocketOrderResponse {
  order_id: number;
  shipment_id: number;
  status: string;
  status_code?: number;
  awb_code?: string;
  courier_name?: string;
  onboarding_completed_now?: number;
}

export async function createShiprocketOrder(
  params: CreateShiprocketOrderParams
): Promise<CreateShiprocketOrderResponse> {
  const pickupLocation =
    params.pickupLocation?.trim() || getDefaultPickupLocation();

  const orderDate =
    params.orderDate ||
    new Date().toISOString().replace("T", " ").slice(0, 16);

  const payload = {
    order_id: params.orderId,
    order_date: orderDate,
    pickup_location: pickupLocation,
    comment: params.comment || "Dropply B2B Wholesale Shipment",
    billing_customer_name: params.billingCustomerName,
    billing_last_name: params.billingLastName || "",
    billing_address: params.billingAddress,
    billing_city: params.billingCity,
    billing_pincode: params.billingPincode,
    billing_state: params.billingState,
    billing_country: "India",
    billing_email: params.billingEmail,
    billing_phone: params.billingPhone.replace(/\D/g, "").slice(-10),
    shipping_is_billing: true,
    order_items: params.orderItems.map((item) => ({
      name: item.name.slice(0, 180),
      sku: item.sku,
      units: item.units,
      selling_price: roundToPaise(item.selling_price),
      ...(item.hsn ? { hsn: item.hsn } : {}),
      ...(item.tax !== undefined ? { tax: item.tax } : {}),
    })),
    payment_method: params.paymentMethod,
    sub_total: roundToPaise(params.subTotal),
    length: Math.max(10, Math.round(params.lengthCm)),
    breadth: Math.max(10, Math.round(params.breadthCm)),
    height: Math.max(5, Math.round(params.heightCm)),
    weight: Math.max(0.5, roundToPaise(params.weightKg)),
  };

  return shiprocketFetch<CreateShiprocketOrderResponse>("/orders/create/adhoc", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ============================================================================
// CANCEL & TRACK
// ============================================================================

export async function cancelShiprocketOrder(orderIds: Array<string | number>) {
  return shiprocketFetch<{ message?: string }>("/orders/cancel", {
    method: "POST",
    body: JSON.stringify({ ids: orderIds }),
  });
}

export async function trackShiprocketShipment(awbCode: string) {
  try {
    return await shiprocketFetch<Record<string, unknown>>(
      `/courier/track/awb/${encodeURIComponent(awbCode)}`
    );
  } catch (err) {
    logger.warn("[Shiprocket] Live tracking lookup failed", {
      awbCode,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

// ============================================================================
// DROPPLY SUB-ORDER INTEGRATION
// ============================================================================

export async function createShiprocketSubOrderShipment(
  subOrderId: string,
  pickupLocationOverride?: string
) {
  const subOrder = await prisma.supplierSubOrder.findUnique({
    where: { id: subOrderId },
    include: {
      warehouse: true,
      order: {
        include: {
          buyer: {
            include: { user: { select: { email: true } } },
          },
        },
      },
      items: {
        include: { variant: true },
      },
    },
  });

  if (!subOrder) {
    throw new Error(`Sub-order not found: ${subOrderId}`);
  }

  const pickupLocation =
    pickupLocationOverride?.trim() ||
    subOrder.pickupLocationName?.trim() ||
    subOrder.warehouse.delhiveryName?.trim() ||
    getDefaultPickupLocation();

  const totalWeightKg = calculateCartonsWeightKg(
    subOrder.items.map((it) => ({
      weightGrams: it.variant.weightGrams,
      lengthCm: it.variant.lengthCm,
      breadthCm: it.variant.breadthCm,
      heightCm: it.variant.heightCm,
      packsQty: it.packsQty,
    }))
  );

  const maxL = Math.max(20, ...subOrder.items.map((i) => i.variant.lengthCm || 20));
  const maxB = Math.max(15, ...subOrder.items.map((i) => i.variant.breadthCm || 15));
  const maxH = Math.max(10, ...subOrder.items.map((i) => i.variant.heightCm || 10));

  const subTotal = roundToPaise(
    subOrder.items.reduce((sum, item) => sum + item.lineTotal, 0)
  );

  const srOrder = await createShiprocketOrder({
    orderId: subOrder.subOrderNumber,
    pickupLocation,
    billingCustomerName: subOrder.order.shippingName,
    billingAddress: subOrder.order.shippingAddress,
    billingCity: subOrder.order.shippingCity,
    billingPincode: subOrder.order.shippingPincode,
    billingState: subOrder.order.shippingState,
    billingEmail: subOrder.order.buyer.user.email || "info@dropply.in",
    billingPhone: subOrder.order.shippingPhone,
    paymentMethod: subOrder.order.paymentMode === "ADVANCE_20" ? "COD" : "Prepaid",
    subTotal,
    lengthCm: maxL,
    breadthCm: maxB,
    heightCm: maxH,
    weightKg: totalWeightKg,
    orderItems: subOrder.items.map((it) => ({
      name: `${it.productName} (${it.packLabel})`,
      sku: it.variant.variantSku,
      units: it.packsQty,
      selling_price: it.buyerUnitPrice,
      hsn: it.hsnCode,
      tax: it.gstRate,
    })),
  });

  const trackingRef = srOrder.awb_code || `SR-${srOrder.shipment_id}`;

  return prisma.supplierSubOrder.update({
    where: { id: subOrder.id },
    data: {
      waybill: trackingRef,
      courierName: srOrder.courier_name || "Shiprocket",
      pickupLocationName: pickupLocation,
      trackingUrl: srOrder.awb_code
        ? `https://shiprocket.co/tracking/${srOrder.awb_code}`
        : null,
      status: "MANIFESTED",
      dispatchedAt: new Date(),
    },
  });
}

export async function autoCreateShiprocketShipmentsForOrder(orderId: string) {
  if (!isShiprocketConfigured()) return;
  if (process.env.SHIPROCKET_AUTO_SHIPMENT === "false") return;

  const subOrders = await prisma.supplierSubOrder.findMany({
    where: { orderId, waybill: null },
    select: { id: true },
  });

  for (const sub of subOrders) {
    try {
      await createShiprocketSubOrderShipment(sub.id);
    } catch (err) {
      logger.error("[Shiprocket] Auto-shipment failed", {
        orderId,
        subOrderId: sub.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
