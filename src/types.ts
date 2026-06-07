/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Tenant {
  id: string;
  name: string;
  niche: string;
  logo: string;
  bannerImage: string;
  colors: {
    primary: string; // hex
    secondary: string; // hex
    accent: string; // hex
    bgGradient: string; // tailwind gradient from/to or custom css
  };
  description: string;
  shippingOriginCep: string;
  shippingOriginAddress: string;
  gatewayProvider: 'stripe' | 'mercado_pago' | 'pagarme';
  gatewayApiKey: string; // Simulação de chaves privadas do lojista
  gatewayPixToken: string;
  commissionRatePercent: number; // Porcentagem que a plataforma SaaS retém
  active: boolean; // Se o lojista está habilitado ou bloqueado pelo Super Admin
  totalRevenue: number; // Faturamento próprio
  totalOrders: number; // Quantidade de pedidos recebidos
}

export interface Product {
  id: string;
  tenant_id: string; // Vínculo estrito com o lojista
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  category: string;
  collection: string;
  description: string;
  composition: string;
  washingInstructions: string;
  sizingChart: {
    size: string;
    bust: string;
    waist: string;
    hips: string;
    length: string;
  }[];
  colors: {
    name: string;
    hex: string;
  }[];
  sizes: string[];
  images: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  stock: number; // Estoque físico para o Painel do Lojista
}

export interface CartItem {
  id: string; // Dynamic combination of product.id + selectedColor + selectedSize
  tenant_id: string; // Vínculo com a loja para garantir carrinho isolado ou limpo
  product: Product;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

export interface Coupon {
  code: string;
  tenant_id: string; // Cupom é vinculado a loja do lojista específico
  discountType: 'percentage' | 'fixed';
  value: number;
  minSubtotal?: number;
}

export interface ShippingOption {
  id: string;
  carrier: string;
  price: number;
  days: number;
}

export interface OrderState {
  id?: string;
  tenant_id: string; // ID da loja onde a compra foi feita
  fullName: string;
  email: string;
  phone: string;
  cpf: string;
  cep: string;
  address: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  shippingCarrierId: string;
  paymentMethod: 'pix' | 'credit_card' | 'boleto';
  
  // Credit Card Info
  cardNumber: string;
  cardName: string;
  cardExpiry: string;
  cardCvv: string;
  installments: number;
  
  // Consent
  lgpdConsent: boolean;
  
  // Detalhes SaaS Split
  amountPlatformFee: number; // Taxa de intermediação do split retido pela plataforma
  amountTenantNet: number; // Saldo líquido creditado para a conta do lojista
  status: 'pending' | 'processing' | 'paid' | 'shipped'; // Status transacional atual
  createdAt: string;
}
