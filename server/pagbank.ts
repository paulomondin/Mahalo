import { ENV } from "./_core/env";

function getPagBankBaseUrl(): string {
  const env = process.env.PAGBANK_ENVIRONMENT ?? ENV.pagbankEnvironment;
  return env === "production"
    ? "https://api.pagseguro.com"
    : "https://sandbox.api.pagseguro.com";
}

function getPagBankToken(): string {
  return process.env.PAGBANK_API_TOKEN ?? ENV.pagbankApiToken;
}

interface PagBankCustomer {
  name: string;
  email: string;
  tax_id: string;
  phones: Array<{
    country: string;
    area: string;
    number: string;
    type: "MOBILE" | "HOME" | "BUSINESS";
  }>;
}

interface PagBankItem {
  reference_id: string;
  name: string;
  quantity: number;
  unit_amount: number; // em centavos
}

interface PagBankAddress {
  street: string;
  number: string;
  complement?: string;
  locality: string;
  city: string;
  region_code: string;
  country: string;
  postal_code: string;
}

interface PagBankCharge {
  reference_id: string;
  description: string;
  amount: {
    value: number; // em centavos
    currency: string;
  };
  payment_method: {
    type: "CREDIT_CARD" | "DEBIT_CARD" | "BOLETO";
    installments: number;
    capture: boolean;
    card:
      | {
          // Dados abertos (apenas para PCI-DSS - NÃO usar em produção)
          number: string;
          exp_month: string;
          exp_year: string;
          security_code: string;
          holder: { name: string };
        }
      | {
          // Dados criptografados via SDK PagSeguro (recomendado)
          encrypted: string;
          store?: boolean;
          holder?: { name: string; tax_id?: string };
        };
    // Autenticação 3DS (obrigatório para débito)
    authentication_method?: {
      type: "THREEDS";
      id: string;
    };
  };
}

interface PagBankQrCode {
  amount: {
    value: number; // em centavos
  };
  expiration_date: string; // ISO 8601 ex: "2026-03-04T23:59:59-03:00"
}

interface CreateOrderParams {
  reference_id: string;
  customer: PagBankCustomer;
  items: PagBankItem[];
  shipping?: {
    address: PagBankAddress;
  };
  notification_urls: string[];
  // PIX usa qr_codes; Cartão usa charges
  charges?: PagBankCharge[];
  qr_codes?: PagBankQrCode[];
}

interface PagBankOrderResponse {
  id: string;
  reference_id: string;
  created_at: string;
  customer: PagBankCustomer;
  items: PagBankItem[];
  charges?: Array<{
    id: string;
    reference_id: string;
    status: string;
    created_at: string;
    amount: {
      value: number;
      currency: string;
    };
    payment_method: {
      type: string;
    };
    links?: Array<{
      rel: string;
      href: string;
    }>;
  }>;
  qr_codes?: Array<{
    id: string;
    text: string;
    expiration_date: string;
    amount: {
      value: number;
    };
    arrangements: string[];
    links: Array<{
      rel: string;
      href: string;
      media: string;
      type: string;
    }>;
  }>;
  links: Array<{
    rel: string;
    href: string;
  }>;
}

/**
 * Cria um pedido PIX no PagBank usando qr_codes
 */
export async function createPagBankPixOrder(params: {
  reference_id: string;
  customer: PagBankCustomer;
  items: PagBankItem[];
  shipping?: { address: PagBankAddress };
  notification_urls: string[];
  total: number; // em centavos
}): Promise<PagBankOrderResponse> {
  // Expiração em 24 horas
  const expDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const expiration_date = expDate.toISOString().replace("Z", "-03:00").replace(/\.\d{3}-03:00$/, "-03:00");

  const orderParams: CreateOrderParams = {
    reference_id: params.reference_id,
    customer: params.customer,
    items: params.items,
    notification_urls: params.notification_urls,
    qr_codes: [
      {
        amount: { value: params.total },
        expiration_date,
      },
    ],
  };

  if (params.shipping) {
    orderParams.shipping = params.shipping;
  }

  return createPagBankOrder(orderParams);
}

/**
 * Cria um pedido com Cartão de Débito no PagBank usando charges
 * Aceita cartão criptografado via SDK PagSeguro (obrigatório para débito)
 */
export async function createPagBankDebitCardOrder(params: {
  reference_id: string;
  customer: PagBankCustomer;
  items: PagBankItem[];
  shipping?: { address: PagBankAddress };
  notification_urls: string[];
  total: number; // em centavos
  card: {
    // Cartão criptografado via SDK PagSeguro (obrigatório)
    encrypted: string;
    holder_name: string;
  };
  authenticationId: string; // ID da autenticação 3DS (obrigatório para débito)
}): Promise<PagBankOrderResponse> {
  const cardPayload = {
    encrypted: params.card.encrypted,
    store: false,
    holder: { name: params.card.holder_name },
  };

  const orderParams: CreateOrderParams = {
    reference_id: params.reference_id,
    customer: params.customer,
    items: params.items,
    notification_urls: params.notification_urls,
    charges: [
      {
        reference_id: params.reference_id,
        description: `Pedido ${params.reference_id}`,
        amount: { value: params.total, currency: "BRL" },
        payment_method: {
          type: "DEBIT_CARD",
          installments: 1,
          capture: true,
          card: cardPayload,
          authentication_method: {
            type: "THREEDS",
            id: params.authenticationId,
          },
        },
      },
    ],
  };

  if (params.shipping) {
    orderParams.shipping = params.shipping;
  }

  return createPagBankOrder(orderParams);
}

/**
 * Cria um pedido com Cartão de Crédito no PagBank usando charges
 * Aceita cartão criptografado via SDK PagSeguro (recomendado) ou dados abertos (apenas PCI-DSS)
 */
export async function createPagBankCreditCardOrder(params: {
  reference_id: string;
  customer: PagBankCustomer;
  items: PagBankItem[];
  shipping?: { address: PagBankAddress };
  notification_urls: string[];
  total: number; // em centavos
  installments?: number; // número de parcelas (padrão: 1)
  card:
    | {
        // Cartão criptografado via SDK PagSeguro (recomendado)
        encrypted: string;
        holder_name: string;
      }
    | {
        // Dados abertos (apenas para PCI-DSS)
        number: string;
        exp_month: string;
        exp_year: string;
        security_code: string;
        holder_name: string;
      };
}): Promise<PagBankOrderResponse> {
  const cardPayload =
    "encrypted" in params.card
      ? {
          encrypted: params.card.encrypted,
          store: false,
          holder: { name: params.card.holder_name },
        }
      : {
          number: params.card.number.replace(/\s/g, ""),
          exp_month: params.card.exp_month,
          exp_year: params.card.exp_year,
          security_code: params.card.security_code,
          holder: { name: params.card.holder_name },
        };

  const orderParams: CreateOrderParams = {
    reference_id: params.reference_id,
    customer: params.customer,
    items: params.items,
    notification_urls: params.notification_urls,
    charges: [
      {
        reference_id: params.reference_id,
        description: `Pedido ${params.reference_id}`,
        amount: { value: params.total, currency: "BRL" },
        payment_method: {
          type: "CREDIT_CARD",
          installments: params.installments ?? 1,
          capture: true,
          card: cardPayload,
        },
      },
    ],
  };

  if (params.shipping) {
    orderParams.shipping = params.shipping;
  }

  return createPagBankOrder(orderParams);
}

/**
 * Cria uma sessão 3DS no PagBank para autenticação de cartão de débito
 */
export async function createPagBank3DSSession(): Promise<string> {
  const response = await fetch(`${getPagBankBaseUrl()}/3ds-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getPagBankToken()}`,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`PagBank 3DS Session Error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.id as string;
}

/**
 * Obtém a chave pública do PagBank para criptografia de cartão no frontend
 */
export async function getPagBankPublicKey(): Promise<string> {
  const response = await fetch(`${getPagBankBaseUrl()}/public-keys`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getPagBankToken()}`,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ type: "card" }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`PagBank Public Key Error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.public_key as string;
}

/**
 * Cria um pedido no PagBank (função base)
 */
export async function createPagBankOrder(
  params: CreateOrderParams
): Promise<PagBankOrderResponse> {
  const response = await fetch(`${getPagBankBaseUrl()}/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getPagBankToken()}`,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("PagBank API Error:", error);
    throw new Error(`PagBank API Error: ${response.status} - ${error}`);
  }

  return response.json();
}

/**
 * Consulta um pedido no PagBank
 */
export async function getPagBankOrder(
  orderId: string
): Promise<PagBankOrderResponse> {
  const response = await fetch(`${getPagBankBaseUrl()}/orders/${orderId}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${getPagBankToken()}`,
      accept: "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`PagBank API Error: ${response.status} - ${error}`);
  }

  return response.json();
}

/**
 * Formata CPF/CNPJ removendo caracteres especiais
 */
export function formatTaxId(taxId: string): string {
  return taxId.replace(/[^\d]/g, "");
}

/**
 * Formata CEP removendo hífen
 */
export function formatPostalCode(postalCode: string): string {
  return postalCode.replace(/[^\d]/g, "");
}

/**
 * Converte valor em reais para centavos
 */
export function toCents(value: number): number {
  return Math.round(value * 100);
}

/**
 * Converte valor em centavos para reais
 */
export function fromCents(value: number): number {
  return value / 100;
}
