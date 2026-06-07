/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, Coupon, ShippingOption, Tenant } from '../types';

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tenant-val-modas',
    name: 'Val Modas',
    niche: 'Moda Feminina Alfaiataria',
    logo: '✨ VAL MODAS',
    bannerImage: 'https://images.unsplash.com/photo-1548624149-f9b1859aa7d0?w=800&auto=format&fit=crop&q=80',
    colors: {
      primary: '#111111', // Preto
      secondary: '#1e40af', // Azul
      accent: '#d4af37', // Dourado
      bgGradient: 'from-blue-500/5 via-amber-500/5 to-transparent',
    },
    description: 'Roupas sofisticadas, blazers elegantes e vestidos memoráveis feitos de alfaiataria premium e tecidos nobres para a mulher executiva e elegante.',
    shippingOriginCep: '01311-200',
    shippingOriginAddress: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP',
    gatewayProvider: 'stripe',
    gatewayApiKey: 'sk_live_val_51Ok92KLasD912389asD128912',
    gatewayPixToken: 'pix_key_val_modas_cnpj_891294812@banco.com.br',
    commissionRatePercent: 4.5, // 4.5% retido pela plataforma SaaS
    active: true,
    totalRevenue: 12439.90,
    totalOrders: 32
  },
  {
    id: 'tenant-solares',
    name: 'Solares Beachwear',
    niche: 'Moda Praia & Resort Tropical',
    logo: '☀️ SOLARES RESORT',
    bannerImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    colors: {
      primary: '#0f172a', // Preto Azulado
      secondary: '#3b82f6', // Azul
      accent: '#eab308', // Dourado
      bgGradient: 'from-blue-500/5 via-yellow-500/5 to-transparent',
    },
    description: 'Biquínis, saídas de praia leves, chapéus e vestimentas resort de alto conforto para curtir o sol com estilo refinado e materiais reciclados oceânicos.',
    shippingOriginCep: '22041-011',
    shippingOriginAddress: 'Rua Figueiredo de Magalhães, 50 - Copacabana, Rio de Janeiro - RJ',
    gatewayProvider: 'mercado_pago',
    gatewayApiKey: 'mp_prod_solares_api_key_849214732104912aa',
    gatewayPixToken: 'pix_key_solares_beachwear_financeiro@gmail.com',
    commissionRatePercent: 5.0, // 5% de taxa
    active: true,
    totalRevenue: 5980.00,
    totalOrders: 14
  },
  {
    id: 'tenant-sophistique',
    name: 'Sophistique Sapataria',
    niche: 'Calçados Nobres em Couro',
    logo: '👠 SOPHISTIQUE',
    bannerImage: 'https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=800&auto=format&fit=crop&q=80',
    colors: {
      primary: '#18181b', // Preto Zinco
      secondary: '#2563eb', // Azul
      accent: '#f59e0b', // Dourado
      bgGradient: 'from-blue-600/5 via-yellow-500/5 to-transparent',
    },
    description: 'Mocassins, scarpins de salto agulha, botas de montaria e sandálias sob medida produzidos de forma manual e artesanal em couro legítimo certificado.',
    shippingOriginCep: '14400-010',
    shippingOriginAddress: 'Rua Major Claudiano, 1800 - Centro, Franca - SP (Capital do Calçado)',
    gatewayProvider: 'pagarme',
    gatewayApiKey: 'ak_live_sophistique_ca89f1a2389df91823bc',
    gatewayPixToken: 'pix_key_sophistique_financeiro_itau_8941249@mercadopago.br',
    commissionRatePercent: 6.0, // 6% de taxa
    active: true,
    totalRevenue: 8420.00,
    totalOrders: 19
  }
];

export const PRODUCTS: Product[] = [
  // Tenant 1: Val Modas
  {
    id: 'val-001',
    tenant_id: 'tenant-val-modas',
    name: 'Blazer Alfaiataria Atenas',
    price: 389.90,
    originalPrice: 459.90,
    rating: 4.9,
    reviewsCount: 124,
    category: 'blazers',
    collection: 'Alfaiataria Chic',
    description: 'Blazer estruturado com ombreiras discretas, modelagem slim alongada e abotoamento duplo frontal. Confeccionado em crepe de alfaiataria premium de alta densidade, garante caimento perfeito e elegante para composições clássicas ou casuais chiques.',
    composition: '92% Poliéster, 8% Elastano. Forro interno: 100% Acetato.',
    washingInstructions: 'Lavagem profissional a seco. Não alvejar. Ferro em temperatura mínima de até 110°C.',
    colors: [
      { name: 'Terracota', hex: '#c05c3e' },
      { name: 'Off-White', hex: '#faf9f5' },
      { name: 'Petróleo', hex: '#213343' }
    ],
    sizes: ['PP', 'P', 'M', 'G', 'GG'],
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1548624149-f9b1859aa7d0?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: 'PP', bust: '84-88 cm', waist: '64-68 cm', hips: '92-96 cm', length: '72 cm' },
      { size: 'P', bust: '89-93 cm', waist: '69-73 cm', hips: '97-101 cm', length: '73 cm' },
      { size: 'M', bust: '94-98 cm', waist: '74-78 cm', hips: '102-106 cm', length: '74 cm' },
      { size: 'G', bust: '99-103 cm', waist: '79-83 cm', hips: '107-111 cm', length: '75 cm' },
      { size: 'GG', bust: '104-110 cm', waist: '84-90 cm', hips: '112-118 cm', length: '76 cm' }
    ],
    isBestSeller: true,
    stock: 42
  },
  {
    id: 'val-002',
    tenant_id: 'tenant-val-modas',
    name: 'Vestido Midi Silk Sensation',
    price: 429.00,
    rating: 4.8,
    reviewsCount: 89,
    category: 'vestidos',
    collection: 'Noite Glam',
    description: 'Vestido midi em cetim de seda encorpado com decote degagê (cowl neck), alças finas reguláveis com delicado cruzamento nas costas e fenda profunda lateral. Fluidez encantadora que esculpe a silhueta com extrema feminilidade e luxo.',
    composition: '100% Seda Sintética Premium.',
    washingInstructions: 'Lavar à mão em água fria. Secar à sombra. Não torcer. Passar do avesso com ferro morno.',
    colors: [
      { name: 'Verde Esmeralda', hex: '#114a43' },
      { name: 'Negro Classic', hex: '#111111' },
      { name: 'Fúcsia', hex: '#c51b7d' }
    ],
    sizes: ['PP', 'P', 'M', 'G'],
    images: [
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1539008885128-fc303478d6aa?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: 'PP', bust: '80-84 cm', waist: '60-64 cm', hips: '88-92 cm', length: '118 cm' },
      { size: 'P', bust: '85-89 cm', waist: '65-69 cm', hips: '93-97 cm', length: '120 cm' },
      { size: 'M', bust: '90-94 cm', waist: '70-74 cm', hips: '98-102 cm', length: '122 cm' },
      { size: 'G', bust: '95-100 cm', waist: '75-80 cm', hips: '103-108 cm', length: '124 cm' }
    ],
    isNewArrival: true,
    stock: 18
  },
  {
    id: 'val-003',
    tenant_id: 'tenant-val-modas',
    name: 'Calça Pantalona Linen Soft',
    price: 249.90,
    originalPrice: 299.90,
    rating: 4.7,
    reviewsCount: 52,
    category: 'calcas',
    collection: 'Essenciais',
    description: 'Calça pantalona de cintura super alta, com pregas frontais refinadas, bolsos faca funcionais e passantes largos. Tecido mescla de linho com viscose, proporcionando o visual sofisticado do linho rústico misturado ao toque macio.',
    composition: '55% Linho Nobre, 45% Viscose.',
    washingInstructions: 'Lavar em ciclo delicado na máquina. Usar sabão neutro. Não secar em secadora.',
    colors: [
      { name: 'Areia Off', hex: '#e3d6c0' },
      { name: 'Verde Oliva', hex: '#586249' },
      { name: 'Preto Coal', hex: '#242424' }
    ],
    sizes: ['P', 'M', 'G', 'GG'],
    images: [
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: 'P', bust: 'N/A', waist: '68-72 cm', hips: '96-102 cm', length: '108 cm' },
      { size: 'M', bust: 'N/A', waist: '73-77 cm', hips: '103-108 cm', length: '110 cm' },
      { size: 'G', bust: 'N/A', waist: '78-83 cm', hips: '109-114 cm', length: '112 cm' },
      { size: 'GG', bust: 'N/A', waist: '84-89 cm', hips: '115-120 cm', length: '113 cm' }
    ],
    isBestSeller: true,
    stock: 35
  },

  // Tenant 2: Solares Beachwear
  {
    id: 'sol-001',
    tenant_id: 'tenant-solares',
    name: 'Biquíni Cintura Alta Copacabana',
    price: 189.90,
    originalPrice: 229.00,
    rating: 4.8,
    reviewsCount: 61,
    category: 'biquinis',
    collection: 'Verão Marisol',
    description: 'Conjunto de biquíni hot pant de cintura alta com textura canelada suave e proteção UV50+. O top possui aro de sustentação anatômico e alças reguláveis largas, garantindo ajuste perfeito e seguro para banhos de mar com elegância atemporal.',
    composition: '84% Poliamida Reciclada, 16% Elastano. Forro: 100% Poliamida.',
    washingInstructions: 'Lavar à mão com sabão neutro imediatamente após o mar. Secar exclusivamente sob a sombra.',
    colors: [
      { name: 'Verde Esmeralda', hex: '#059669' },
      { name: 'Coral Solares', hex: '#ff6b6b' },
      { name: 'Preto Matte', hex: '#111111' }
    ],
    sizes: ['P', 'M', 'G', 'GG'],
    images: [
      'https://images.unsplash.com/photo-1582533561751-ef6f6ab93a2e?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1501908731398-20b651401354?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: 'PP', bust: '80-84 cm', waist: '60-64 cm', hips: '88-92 cm', length: 'N/A' },
      { size: 'P', bust: '85-89 cm', waist: '65-69 cm', hips: '93-97 cm', length: 'N/A' },
      { size: 'M', bust: '90-94 cm', waist: '70-74 cm', hips: '98-102 cm', length: 'N/A' },
      { size: 'G', bust: '95-99 cm', waist: '75-79 cm', hips: '103-107 cm', length: 'N/A' },
      { size: 'GG', bust: '100-106 cm', waist: '80-86 cm', hips: '108-114 cm', length: 'N/A' }
    ],
    isBestSeller: true,
    stock: 28
  },
  {
    id: 'sol-002',
    tenant_id: 'tenant-solares',
    name: 'Saída de Praia Chemise Linen',
    price: 269.00,
    rating: 4.9,
    reviewsCount: 37,
    category: 'saidas',
    collection: 'Resort Chic',
    description: 'Chemise longa de shape fluido em puro tricoline de viscose respirável com botões em madrepérola natural. Perfeita para usar aberta sobre o biquíni em almoços após o banho de sol ou fechada com cinto para passeios na marina.',
    composition: '100% Viscose de Origem Florestal Controlada.',
    washingInstructions: 'Lavar à mão. Não torcer. Secar em cabide para manter a fibra alinhada. Passar em temperatura de seda.',
    colors: [
      { name: 'Branco Areia', hex: '#fdfdfd' },
      { name: 'Azul Egeu', hex: '#0284c7' }
    ],
    sizes: ['P', 'M', 'G'],
    images: [
      'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1515462277126-270d878326e5?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: 'P', bust: '92 cm', waist: '100 cm', hips: '110 cm', length: '128 cm' },
      { size: 'M', bust: '98 cm', waist: '106 cm', hips: '116 cm', length: '130 cm' },
      { size: 'G', bust: '104 cm', waist: '112 cm', hips: '122 cm', length: '132 cm' }
    ],
    isNewArrival: true,
    stock: 14
  },

  // Tenant 3: Sophistique Sapataria
  {
    id: 'sop-001',
    tenant_id: 'tenant-sophistique',
    name: 'Mocassim Classic Bovino',
    price: 299.90,
    originalPrice: 349.90,
    rating: 4.9,
    reviewsCount: 88,
    category: 'sapatos',
    collection: 'Artesanal Italiano',
    description: 'Mocassim clássico sem salto confeccionado inteiramente de forma artesanal em Franca (SP). Couro bovino nobre texturizado extra macio, costurador manual na biqueira e solado bipartido antiderrapante com inserções de borracha premium para durabilidade e extremo conforto.',
    composition: '100% Couro legítimo certificado. Palmilha: Espuma inteligente densidade 28 com cobertura de couro.',
    washingInstructions: 'Não molhar. Limpar apenas com pano levemente úmido. Usar hidratante específico para couro a cada 6 meses.',
    colors: [
      { name: 'Whisky Vintage', hex: '#b45309' },
      { name: 'Preto Nobre', hex: '#111111' },
      { name: 'Burgundy Deep', hex: '#881337' }
    ],
    sizes: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48'],
    images: [
      'https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1449505278894-297fdb3edbc1?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: '36', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '24.0 cm' },
      { size: '37', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '24.7 cm' },
      { size: '38', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '25.3 cm' },
      { size: '39', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '26.0 cm' },
      { size: '40', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '26.7 cm' },
      { size: '41', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '27.3 cm' },
      { size: '42', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '28.0 cm' },
      { size: '43', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '28.7 cm' },
      { size: '44', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '29.3 cm' },
      { size: '45', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '30.0 cm' },
      { size: '46', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '30.7 cm' },
      { size: '47', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '31.3 cm' },
      { size: '48', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '32.0 cm' }
    ],
    isBestSeller: true,
    stock: 22
  },
  {
    id: 'sop-002',
    tenant_id: 'tenant-sophistique',
    name: 'Scarpin Salto Agulha Royal',
    price: 380.00,
    rating: 4.7,
    reviewsCount: 45,
    category: 'sapatos',
    collection: 'Noite Real',
    description: 'Elegante scarpin de salto fino agulha de 9 centímetros, confeccionado em nobuck pelica legítimo de toque sedoso. Modelagem com decote no peito do pé que alonga visualmente a silhueta, finalizado com solado laqueado bordeaux que confere alto requinte e status.',
    composition: 'Cabedal: Nobuck Suíço Bovino. Forração interna: Suede Soft Confort. Salto: Resina poliacrílica de alta resistência.',
    washingInstructions: 'Escovar suavemente com escova de cerdas de latão macias. Proteger da chuva e líquidos.',
    colors: [
      { name: 'Roxo Imperial', hex: '#6366f1' },
      { name: 'Preto Onix', hex: '#1b1b1f' },
      { name: 'Nude Real', hex: '#dfb799' }
    ],
    sizes: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48'],
    images: [
      'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1596568300556-a3b9f4ca359b?w=800&auto=format&fit=crop&q=80'
    ],
    sizingChart: [
      { size: '36', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '37', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '38', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '39', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '40', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '41', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '42', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '43', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '44', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '45', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '46', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '47', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' },
      { size: '48', bust: 'N/A', waist: 'N/A', hips: 'N/A', length: '9 cm Salto' }
    ],
    isNewArrival: true,
    stock: 15
  }
];

export const COUPONS: Coupon[] = [
  // Cupons segmentados por Tenant ID
  { code: 'VAL10', tenant_id: 'tenant-val-modas', discountType: 'percentage', value: 10 },
  { code: 'VALSALAOSEMANAL', tenant_id: 'tenant-val-modas', discountType: 'fixed', value: 50, minSubtotal: 350 },
  { code: 'SOLARESVERAO', tenant_id: 'tenant-solares', discountType: 'percentage', value: 15 },
  { code: 'SOPHPAZ', tenant_id: 'tenant-sophistique', discountType: 'fixed', value: 40, minSubtotal: 250 }
];

export const SHIPPING_OPTIONS_BY_TENANT = (cep: string, tenantId: string): ShippingOption[] => {
  const cleanCep = cep.replace(/\D/g, '');
  if (!cleanCep || cleanCep.length < 5) return [];
  
  // Custom logic simulate distance depending on origin tenant_id
  const baseHeuristic = parseInt(cleanCep.substring(0, 3));
  
  // Heuristics:
  // Val Modas (SP - 01311-200)
  // Solares (RJ - 22041-011)
  // Sophistique (Franca-SP - 14400-010)
  
  let priceFactor = 1.0;
  let labelPrefix = '';
  
  if (tenantId === 'tenant-val-modas') {
    // Escapes around São Paulo
    priceFactor = Math.abs(baseHeuristic - 13) % 4 + 1.2;
    labelPrefix = 'Val Logística (Expressa SP)';
  } else if (tenantId === 'tenant-solares') {
    // Escapes around Rio de Janeiro
    priceFactor = Math.abs(baseHeuristic - 22) % 4 + 1.4;
    labelPrefix = 'Solares Frete Maritimo/Rápido';
  } else {
    // Escapes around Franca/Interior SP
    priceFactor = Math.abs(baseHeuristic - 14) % 4 + 1.1;
    labelPrefix = 'Sophistique Air Cargo';
  }

  return [
    {
      id: 'local_express',
      carrier: `${labelPrefix} d+1`,
      price: Number((12.90 + priceFactor * 4).toFixed(2)),
      days: priceFactor < 2 ? 1 : 2
    },
    {
      id: 'correios_sedex',
      carrier: 'Correios SEDEX Express',
      price: Number((19.50 + priceFactor * 5).toFixed(2)),
      days: priceFactor < 2 ? 2 : 4
    },
    {
      id: 'correios_pac',
      carrier: 'Correios PAC Econômico',
      price: Number((8.90 + priceFactor * 2.5).toFixed(2)),
      days: priceFactor < 2 ? 4 : 8
    }
  ];
};
