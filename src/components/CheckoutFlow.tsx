/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  MapPin, 
  CreditCard, 
  QrCode, 
  Receipt, 
  ShieldCheck, 
  CheckCircle,
  Copy,
  Clock,
  Download,
  Lock,
  ChevronRight,
  Sparkles,
  Info,
  HelpCircle,
  Share2,
  Loader2
} from 'lucide-react';
import { CartItem, Coupon, OrderState, Tenant } from '../types';
import { SHIPPING_OPTIONS_BY_TENANT } from '../data/products';

interface CheckoutFlowProps {
  cart: CartItem[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  appliedCoupon: Coupon | null;
  tenant: Tenant; // Inquilino ativo para White Label
  initialCep?: string;
  onUpdateShippingCost?: (newCost: number) => void;
  onBack: () => void;
  onOrderComplete: (orderState: OrderState, paymentMethod: string, token: string | null) => void;
  pixStatus: 'pending' | 'processing' | 'confirmed';
  setPixStatus: React.Dispatch<React.SetStateAction<'pending' | 'processing' | 'confirmed'>>;
  onGenerateToken: (token: string) => void;
}

export default function CheckoutFlow({
  cart,
  subtotal,
  shippingCost,
  discount,
  appliedCoupon,
  tenant,
  initialCep,
  onUpdateShippingCost,
  onBack,
  onOrderComplete,
  pixStatus,
  setPixStatus,
  onGenerateToken
}: CheckoutFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [copiedPix, setCopiedPix] = useState(false);
  const [sharedPix, setSharedPix] = useState(false);
  const [copiedBoleto, setCopiedBoleto] = useState(false);
  const [pixCountdown, setPixCountdown] = useState(300); // 5 minutes
  const [isTokenizingCard, setIsTokenizingCard] = useState(false);
  const [cardToken, setCardToken] = useState<string | null>(null);
  const [isCepLoading, setIsCepLoading] = useState(false);

  const [localShippingCost, setLocalShippingCost] = useState(shippingCost);

  // Core Order billing state
  const total = subtotal + localShippingCost - discount;

  // Lógica de Split de Pagamento Multi-Contas (Pilar 4)
  const amountPlatformFee = Number(((total * tenant.commissionRatePercent) / 100).toFixed(2));
  const amountTenantNet = Number((total - amountPlatformFee).toFixed(2));

  const [form, setForm] = useState<OrderState>({
    tenant_id: tenant.id,
    fullName: 'Saniel Oliveira Silva',
    email: 'sanieloliveirasilva@gmail.com',
    phone: '(11) 98765-4321',
    cpf: '123.456.789-00',
    cep: initialCep || '01311-200',
    address: 'Avenida Paulista',
    number: '1000',
    complement: 'Apt 42B',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    shippingCarrierId: 'local_express',
    paymentMethod: 'pix',
    cardNumber: '',
    cardName: '',
    cardExpiry: '',
    cardCvv: '',
    installments: 1,
    lgpdConsent: true,
    amountPlatformFee: amountPlatformFee,
    amountTenantNet: amountTenantNet,
    status: 'pending',
    createdAt: new Date().toISOString()
  });

  // Atualiza faturamento de split caso o total mude
  useEffect(() => {
    setForm(prev => ({
      ...prev,
      tenant_id: tenant.id,
      amountPlatformFee,
      amountTenantNet
    }));
  }, [total, tenant, amountPlatformFee, amountTenantNet]);

  // Countdown for PIX QR Code expiring
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 3 && form.paymentMethod === 'pix' && pixStatus === 'pending') {
      timer = setInterval(() => {
        setPixCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, form.paymentMethod, pixStatus]);

  // Form input change helper
  const updateField = (field: keyof OrderState, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  // Highly robust CEP lookup using async/await and robust fallfalls with BrasilAPI, ViaCEP and AwesomeAPI
  const triggerCepLookup = async (cepToSearch: string) => {
    const cleanCep = cepToSearch.replace(/\D/g, '');
    if (cleanCep.length !== 8) return;

    // Recalcular frete e selecionar portadora localmente de forma síncrona
    const options = SHIPPING_OPTIONS_BY_TENANT(cleanCep, tenant.id);
    if (options && options.length > 0) {
      const newCost = options[0].price;
      setLocalShippingCost(newCost);
      setForm(prev => ({ ...prev, shippingCarrierId: options[0].id }));
      if (onUpdateShippingCost) {
        onUpdateShippingCost(newCost);
      }
    }

    setIsCepLoading(true);
    let success = false;

    // Tentativa 1: BrasilAPI (Muito rápida, robusta, CORS-friendly)
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cep/v1/${cleanCep}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.cep) {
          setForm(prev => ({
            ...prev,
            address: data.street || '',
            neighborhood: data.neighborhood || '',
            city: data.city || '',
            state: data.state || ''
          }));
          success = true;
        }
      }
    } catch (e) {
      console.warn('[BrasilAPI] Falha no CEP', e);
    }

    // Tentativa 2: ViaCEP (Padrão no Brasil)
    if (!success) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        if (res.ok) {
          const data = await res.json();
          if (data && !data.erro) {
            setForm(prev => ({
              ...prev,
              address: data.logradouro || '',
              neighborhood: data.bairro || '',
              city: data.localidade || '',
              state: data.uf || ''
            }));
            success = true;
          }
        }
      } catch (e) {
        console.warn('[ViaCEP] Falha no CEP', e);
      }
    }

    // Tentativa 3: AwesomeAPI
    if (!success) {
      try {
        const res = await fetch(`https://cep.awesomeapi.com.br/json/${cleanCep}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.address) {
            setForm(prev => ({
              ...prev,
              address: data.address || '',
              neighborhood: data.district || '',
              city: data.city || '',
              state: data.state || ''
            }));
            success = true;
          }
        }
      } catch (e) {
        console.warn('[AwesomeAPI] Falha no CEP', e);
      }
    }

    setIsCepLoading(false);
  };

  // Mask CEP and dynamic lookup
  const handleCepChange = (rawValue: string) => {
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 8) value = value.substring(0, 8);
    if (value.length > 5) value = `${value.substring(0, 5)}-${value.substring(5)}`;
    updateField('cep', value);

    const cleanCep = value.replace(/\D/g, '');
    if (cleanCep.length === 8) {
      triggerCepLookup(cleanCep);
    }
  };

  // Pre-fetch CEP automatically on mount if passed from Cart Drawer or initial default
  useEffect(() => {
    const targetCep = initialCep || form.cep;
    if (targetCep) {
      const cleanCep = targetCep.replace(/\D/g, '');
      if (cleanCep.length === 8) {
        triggerCepLookup(cleanCep);
      }
    }
  }, [initialCep]);

  // Mask CPF
  const handleCpfChange = (rawValue: string) => {
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 11) value = value.substring(0, 11);
    
    // Format CPF: 000.000.000-00
    if (value.length > 9) {
      value = `${value.substring(0, 3)}.${value.substring(3, 6)}.${value.substring(6, 9)}-${value.substring(9)}`;
    } else if (value.length > 6) {
      value = `${value.substring(0, 3)}.${value.substring(3, 6)}.${value.substring(6)}`;
    } else if (value.length > 3) {
      value = `${value.substring(0, 3)}.${value.substring(3)}`;
    }
    updateField('cpf', value);
  };

  // Mask Credit Card Number
  const handleCardNumberChange = (rawValue: string) => {
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 16) value = value.substring(0, 16);
    // Add blocks of 4 numbers
    const parts = [];
    for (let i = 0; i < value.length; i += 4) {
      parts.push(value.substring(i, i + 4));
    }
    updateField('cardNumber', parts.join(' '));
  };

  // Mask Expiry Date
  const handleExpiryChange = (rawValue: string) => {
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 4) value = value.substring(0, 4);
    if (value.length > 2) {
      value = `${value.substring(0, 2)}/${value.substring(2)}`;
    }
    updateField('cardExpiry', value);
  };

  // Get Card type badge based on first digit
  const getCardType = (num: string) => {
    const raw = num.replace(/\s+/g, '');
    if (raw.startsWith('4')) return { name: 'Visa', color: 'text-blue-600', hex: '#1a1f71' };
    if (raw.startsWith('5')) return { name: 'Mastercard', color: 'text-red-600', hex: '#eb001b' };
    if (raw.startsWith('3')) return { name: 'American Express', color: 'text-teal-600', hex: '#007bc1' };
    return null;
  };

  const cardBrand = getCardType(form.cardNumber);

  // Dynamic PIX payment emulation key
  const pixCopiaCola = `00020101021226870014br.gov.bcb.pix2565${tenant.id}pagamentos9a2f3e8b0cbd91aecb6caea5204000053039865405${total.toFixed(2)}5802BR5915${tenant.name.replace(/\s+/g, '_').toUpperCase()}_S_A6009SAO_PAULO62070503***6304CA2D`;
  const boletoDigitavelCode = `00190.00009 02334.331294 33333.333339 6 980100000${Math.round(total).toString().padStart(4, '0')}`;

  const copyPixText = () => {
    navigator.clipboard.writeText(pixCopiaCola);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
  };

  const sharePixText = async () => {
    const textToShare = `Código PIX Copia e Cola para pagamento na loja ${tenant.name}:\n\n${pixCopiaCola}\n\nValor: R$ ${total.toFixed(2).replace('.', ',')}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Pagar PIX - ${tenant.name}`,
          text: textToShare,
        });
        setSharedPix(true);
        setTimeout(() => setSharedPix(false), 2000);
      } catch (err) {
        // Fallback to copy the text to clipboard
        navigator.clipboard.writeText(pixCopiaCola);
        setCopiedPix(true);
        setTimeout(() => setCopiedPix(false), 2000);
      }
    } else {
      navigator.clipboard.writeText(pixCopiaCola);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2000);
    }
  };

  const copyBoletoText = () => {
    navigator.clipboard.writeText(boletoDigitavelCode);
    setCopiedBoleto(true);
    setTimeout(() => setCopiedBoleto(false), 2000);
  };

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!form.fullName || !form.email || !form.cpf || !form.cep || !form.address || !form.number) {
        alert('Por favor, preencha todos os campos obrigatórios de endereço e identificação.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      // Validate payment method forms
      if (form.paymentMethod === 'credit_card') {
        const cleanCard = form.cardNumber.replace(/\s+/g, '');
        if (cleanCard.length < 16 || !form.cardName || !form.cardExpiry || form.cardCvv.length < 3) {
          alert('Preencha os dados do cartão de crédito corretamente.');
          return;
        }
        
        // Simulate Direct PCI Encrypted Tokenization in App Client (Pilar 4)
        setIsTokenizingCard(true);
        setTimeout(() => {
          const mockToken = `tok_${tenant.gatewayProvider}_live_${btoa(cleanCard.substring(12) + ':' + form.cardCvv).substring(0, 24)}`;
          setCardToken(mockToken);
          onGenerateToken(mockToken);
          setIsTokenizingCard(false);
          setStep(3); // Go to final review step
        }, 1200);
        return;
      }
      setStep(3);
    }
  };

  const handleSubmitOrder = () => {
    if (!form.lgpdConsent) {
      alert('É necessário aceitar os termos de consentimento da LGPD para processar o pedido.');
      return;
    }

    if (form.paymentMethod === 'pix') {
      // Keep state open awaiting simulated webhook or click confirmation
      if (pixStatus !== 'confirmed') {
        alert(`Aguardando confirmação do pagamento do PIX para finalizar. Use o QR Code ou utilize o Console de Engenharia para simular o Webhook do gateway ${tenant.gatewayProvider.toUpperCase()} de pagamento imediatamente!`);
        return;
      }
    }

    onOrderComplete(form, form.paymentMethod, cardToken);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative pb-10 overflow-y-auto scrollbar-thin">
      
      {/* Header index state bar */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-150 px-2 py-1 flex items-center gap-1.5">
        <button 
          onClick={() => step > 1 ? setStep((step - 1) as any) : onBack()}
          className="p-0.5 rounded-full text-slate-700 hover:bg-slate-150 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="font-display font-bold text-[10px] text-slate-900 uppercase tracking-wider">Checkout Seguro</h2>
          <p className="text-[8.5px] text-slate-700 font-bold">Passo {step} de 3 • {tenant.name}</p>
        </div>
      </div>

      {/* Steps Visual Bar Indicator */}
      <div className="bg-white px-2 py-1 border-b border-slate-100 flex items-center justify-between pointer-events-none shrink-0">
        {[
          { icon: MapPin, num: 1, label: 'Identificação' },
          { icon: CreditCard, num: 2, label: 'Pagamento' },
          { icon: ShieldCheck, num: 3, label: 'Confirmação' }
        ].map((item) => {
          const Icon = item.icon;
          const isActive = step === item.num;
          const isDone = step > item.num;
          return (
            <div key={item.num} className="flex items-center gap-1">
              <div className={`w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold text-[9px] border ${
                isActive 
                  ? 'bg-amber-600 border-amber-600 text-white shadow-xs' 
                  : isDone 
                    ? 'bg-emerald-600 border-emerald-600 text-white' 
                    : 'bg-slate-50 border-slate-300 text-slate-600 font-bold'
              }`}>
                {isDone ? '✓' : item.num}
              </div>
              <span className={`text-[8.5px] font-bold hidden sm:block ${isActive ? 'text-amber-950 font-bold' : isDone ? 'text-emerald-700' : 'text-slate-600'}`}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Step Body forms wrapper */}
      <div className="p-2 space-y-2 flex-1">
        
        {/* STEP 1: Identification & Shipping address */}
        {step === 1 && (
          <div className="space-y-2 animate-fade-in text-slate-900 text-[11px] text-left">
            <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 space-y-1.5">
              <span className="text-[9px] text-amber-900 font-bold uppercase tracking-wider block border-b border-slate-100 pb-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Dados do Comprador (LGPD Protegido)
              </span>

              <div className="space-y-1.5">
                <div>
                  <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Nome Completo</label>
                  <input 
                    type="text" 
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Nome igual identidade"
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">E-mail</label>
                    <input 
                      type="email" 
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="seu@email.com"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">WhatsApp/Tel</label>
                    <input 
                      type="tel" 
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">CPF para Emissão Fiscal</label>
                  <input 
                    type="text" 
                    value={form.cpf}
                    onChange={(e) => handleCpfChange(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 space-y-1.5">
              <span className="text-[9px] text-amber-900 font-bold uppercase tracking-wider block border-b border-slate-100 pb-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-amber-600" />
                Endereço de Entrega
              </span>

              <div className="space-y-1.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-1 relative">
                    <div className="flex justify-between items-center mb-0.5">
                      <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">CEP</label>
                      <button 
                        type="button"
                        onClick={() => triggerCepLookup(form.cep)}
                        disabled={isCepLoading}
                        className="text-[7.5px] text-amber-700 hover:text-amber-800 font-extrabold uppercase tracking-wide flex items-center gap-0.5 cursor-pointer hover:underline disabled:opacity-50"
                      >
                        {isCepLoading ? (
                          <Loader2 className="w-2 h-2 animate-spin text-amber-600" />
                        ) : 'Buscar'}
                      </button>
                    </div>
                    <input 
                      type="text" 
                      value={form.cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      placeholder="00000-000"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono text-slate-950 font-bold"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Endereço (Rua/Aviso)</label>
                    <input 
                      type="text" 
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="Ex: Av. Paulista"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Número</label>
                    <input 
                      type="text" 
                      value={form.number}
                      onChange={(e) => updateField('number', e.target.value)}
                      placeholder="123"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Complemento</label>
                    <input 
                      type="text" 
                      value={form.complement}
                      onChange={(e) => updateField('complement', e.target.value)}
                      placeholder="Ex: Bloco B Apt 20"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-1">
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Bairro</label>
                    <input 
                      type="text" 
                      value={form.neighborhood}
                      onChange={(e) => updateField('neighborhood', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                      required
                    />
                  </div>
                  <div className="col-span-1">
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">Cidade</label>
                    <input 
                      type="text" 
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none"
                      required
                    />
                  </div>
                  <div className="col-span-1">
                    <label className="text-[8px] text-slate-700 font-bold uppercase tracking-wide block">UF / Estado</label>
                    <input 
                      type="text" 
                      value={form.state}
                      onChange={(e) => updateField('state', e.target.value)}
                      maxLength={2}
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-bold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono text-center uppercase"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Methods selections and fields definitions */}
        {step === 2 && (
          <div className="space-y-2 animate-fade-in text-slate-900 text-[11px] text-left">
            {/* Options icons */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'pix', label: 'Pix Dinâmico', icon: QrCode },
                { id: 'credit_card', label: 'Cartão de Crédito', icon: CreditCard },
                { id: 'boleto', label: 'Boleto Bancário', icon: Receipt }
              ].map((m) => {
                const Icon = m.icon;
                const isSelected = form.paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updateField('paymentMethod', m.id)}
                    className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-md border text-center gap-0.5 transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-amber-500/10 border-amber-600 text-amber-950 font-extrabold' 
                        : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-800' : 'text-slate-800'}`} />
                    <span className="text-[8px] font-sans font-bold tracking-tight leading-tight">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub View for Pix description */}
            {form.paymentMethod === 'pix' && (
              <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-md space-y-1 animate-fade-in font-sans">
                <span className="font-bold text-emerald-900 flex items-center gap-1 text-[10px]">
                  <QrCode className="w-3.5 h-3.5" /> Benefícios de Pagar via Pix
                </span>
                <ul className="list-disc pl-4 space-y-0.5 text-emerald-950 text-[9px] leading-relaxed font-medium">
                  <li><strong className="text-emerald-905">Aprovação imediata:</strong> Seu pedido é faturado na hora.</li>
                  <li>Webhook seguro integrado para atualização automática.</li>
                </ul>
              </div>
            )}

            {/* Sub view for credit card form */}
            {form.paymentMethod === 'credit_card' && (
              <div className="bg-white p-2 rounded-md shadow-xs border border-slate-200 space-y-1.5 animate-fade-in">
                <div className="flex flex-col gap-0.5 border-b border-slate-200 pb-0.5 font-sans">
                  <div className="flex justify-between items-center text-[9px]">
                    <span className="text-emerald-900 font-extrabold uppercase tracking-wider block flex items-center gap-1">
                      <Lock className="w-3 h-3 text-emerald-600 animate-pulse" />
                      Cofre PCI-DSS via {tenant.gatewayProvider.toUpperCase()}
                    </span>
                    {cardBrand && (
                      <span className="bg-slate-100 text-slate-900 font-extrabold px-1 py-0.2 rounded flex items-center gap-1 font-mono text-[8px] border border-slate-200">
                        💳 {cardBrand.name}
                      </span>
                    )}
                  </div>
                  <span className="text-[8px] text-slate-800 font-bold font-mono">API Key ativa: {tenant.gatewayApiKey.substring(0, 16)}...</span>
                </div>

                <div className="space-y-1.5 text-[10px]">
                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase block">Número do Cartão</label>
                    <input 
                      type="text" 
                      value={form.cardNumber}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                      placeholder="0000 0000 0000 0000"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase block">Nome Impresso no Cartão</label>
                    <input 
                      type="text" 
                      value={form.cardName}
                      onChange={(e) => updateField('cardName', e.target.value.toUpperCase())}
                      placeholder="EX: SANIEL O SILVA"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[8px] text-slate-700 font-bold uppercase block">Vencimento (MM/AA)</label>
                      <input 
                        type="text" 
                        value={form.cardExpiry}
                        onChange={(e) => handleExpiryChange(e.target.value)}
                        placeholder="MM/AA"
                        className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono text-center"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-700 font-bold uppercase block">Cód. Segurança (CVV)</label>
                      <input 
                        type="password" 
                        value={form.cardCvv}
                        onChange={(e) => updateField('cardCvv', e.target.value.replace(/\D/g, '').substring(0, 4))}
                        placeholder="123"
                        maxLength={4}
                        className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-mono text-center"
                        required
                      />
                    </div>
                  </div>

                  {/* Installments options with dynamic calculation based on interest rate */}
                  <div>
                    <label className="text-[8px] text-slate-700 font-bold uppercase block">Opção de Parcelamento</label>
                    <select
                      value={form.installments}
                      onChange={(e) => updateField('installments', parseInt(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-600 text-slate-900 font-semibold rounded-md py-1 px-1.5 text-[10px] focus:outline-none font-sans"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((inst) => {
                        let instPrice = total / inst;
                        let text = `${inst}x de R$ ${instPrice.toFixed(2).replace('.', ',')} sem juros`;
                        
                        if (inst > 3) {
                          // Simple mock formula: 1.5% APR factor for > 3 installments
                          const factor = 1 + (0.012 * inst);
                          const totalWithInterest = total * factor;
                          instPrice = totalWithInterest / inst;
                          text = `${inst}x de R$ ${instPrice.toFixed(2).replace('.', ',')} (Total: R$ ${totalWithInterest.toFixed(2).replace('.', ',')})`;
                        }
                        return (
                          <option key={inst} value={inst}>{text}</option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Sub view for Boleto */}
            {form.paymentMethod === 'boleto' && (
              <div className="bg-amber-50/50 border border-amber-200 p-2 rounded-md space-y-1 animate-fade-in text-slate-700">
                <span className="font-bold text-amber-900 flex items-center gap-1.5 text-[10px]">
                  <Receipt className="w-3.5 h-3.5" /> Informações de Faturamento de Boleto
                </span>
                <p className="text-[9px] leading-relaxed font-sans font-medium">
                  O boleto emitido possui validade para pagamento em até <strong className="text-slate-950">3 dias úteis</strong>. Pode ser pago em qualquer correspondente bancário, aplicativo móvel ou lotérica.
                </p>
                <div className="flex gap-1 items-center text-[8.5px] text-slate-700 font-semibold mt-1 bg-white/70 p-1 rounded border border-slate-200 font-sans">
                  <Info className="w-3 h-3 text-slate-700 shrink-0" />
                  <span>A compensação bancária varia de 24 a 48 horas úteis pós pagamento.</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Final overview review dynamic, dynamic Pix generator */}
        {step === 3 && (
          <div className="space-y-2 animate-fade-in text-slate-900 text-[10.5px] text-left">
            {/* Dynamic visual interface for Pix */}
            {form.paymentMethod === 'pix' && (
              <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 text-center space-y-1.5">
                <span className="text-[9px] text-slate-700 uppercase tracking-wider block font-black">PIX Copia e Cola Gerado</span>
                
                {/* Simulated dynamic QR code (SVG / Visual Block resembling a matrix) */}
                <div className="w-24 h-24 bg-slate-100 rounded-md mx-auto flex items-center justify-center relative p-1 border border-slate-200 animate-pulse">
                  <div className="absolute inset-0 p-2 opacity-95">
                    {/* Visual representation layout matrix */}
                    <div className="w-full h-full flex flex-col justify-between">
                      {[1, 2, 3, 4, 5, 6].map((row) => (
                        <div key={row} className="flex justify-between">
                          {[1, 2, 3, 4, 5, 6].map((col) => (
                            <div 
                              key={col} 
                              className={`w-2.5 h-2.5 rounded-xs ${
                                (row === 1 && col === 1) || (row === 1 && col === 6) || (row === 6 && col === 1) || (row + col) % 3 === 0
                                  ? 'bg-slate-900' 
                                  : 'bg-transparent'
                              }`} 
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Outer center logo for Tenant */}
                  <span className="bg-white font-display text-[7px] font-extrabold px-1 py-0.2 rounded shadow z-10 text-slate-900 border border-slate-200 uppercase">
                    {tenant.name.substring(0, 3)}
                  </span>

                  {/* Payment Overlay State representation */}
                  {pixStatus === 'confirmed' && (
                    <div className="absolute inset-0 bg-emerald-950/95 flex flex-col items-center justify-center p-1 rounded text-white">
                      <CheckCircle className="w-7 h-7 text-white animate-bounce" />
                      <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">Pago e Aprovado</span>
                      <span className="text-[7.5px] opacity-75">Webhooks Triggered</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-amber-950">
                    <Clock className="w-3 h-3 animate-spin-slow text-amber-900" />
                    <span>Expira em: <strong className="font-mono text-amber-950 font-bold">{formatCountdown(pixCountdown)}</strong></span>
                  </div>
                  <p className="text-[8px] text-slate-700 font-bold">Escaneie o QR ou copie a chave transacional abaixo.</p>
                </div>

                <div className="flex flex-col gap-1 pt-0.5">
                  <button
                    onClick={sharePixText}
                    className="w-full bg-slate-900 hover:bg-black text-white font-bold py-1.5 px-2 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer text-[10px] shadow-sm"
                  >
                    <Share2 className="w-3 h-3 text-amber-300 animate-pulse" />
                    {sharedPix ? 'Link Compartilhado!' : 'Compartilhar PIX'}
                  </button>

                  <button
                    onClick={copyPixText}
                    className="w-full bg-slate-100 hover:bg-slate-150 text-slate-900 font-bold py-1 px-2 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-300 text-[10px]"
                  >
                    <Copy className="w-3 h-3 text-slate-700" />
                    {copiedPix ? 'PIX Copiado!' : 'Copiar Chave Pix'}
                  </button>
                  
                  {pixStatus !== 'confirmed' && (
                    <button
                      onClick={() => setPixStatus('confirmed')}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-2 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer text-[10px]"
                    >
                      <Sparkles className="w-3 h-3" />
                      Simular Pagamento no Celular
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Dynamic visual representation for Card confirmation */}
            {form.paymentMethod === 'credit_card' && (
              <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 space-y-1.5">
                <span className="text-[9px] text-slate-700 uppercase tracking-wider block font-black">Cartão Tokenizado com Sucesso</span>
                
                <div className="bg-slate-900 p-2.5 rounded-md text-white relative overflow-hidden flex flex-col justify-between h-24 font-mono border border-slate-800">
                  <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-amber-600/20 rounded-full blur-2xl" />
                  
                  <div className="flex justify-between items-start z-10">
                    <span className="text-[10px] font-black font-display text-amber-400 drop-shadow-sm">{tenant.name.toUpperCase()} SECURE</span>
                    {cardBrand && <span className="text-[10px] font-extrabold text-white drop-shadow-sm">{cardBrand.name}</span>}
                  </div>

                  <div className="py-0.5 z-10">
                    <p className="text-sm font-black tracking-widest text-white drop-shadow-md">•••• •••• •••• {form.cardNumber.length >= 4 ? form.cardNumber.slice(-4) : '0000'}</p>
                  </div>

                  <div className="flex justify-between items-end z-10">
                    <div>
                      <p className="text-[8.5px] text-slate-400 uppercase font-bold">Portador</p>
                      <p className="font-extrabold text-white text-[10.5px] truncate max-w-[130px] drop-shadow-md">{form.cardName || 'NOME INDEFINIDO'}</p>
                    </div>
                    <div>
                      <p className="text-[8.5px] text-slate-400 uppercase font-bold">Validade</p>
                      <p className="font-extrabold text-white text-[10.5px] drop-shadow-md">{form.cardExpiry || 'MM/AA'}</p>
                    </div>
                  </div>
                </div>

                <div className="text-[9px] text-slate-705 bg-slate-50 p-1.5 rounded border border-slate-200 leading-normal font-sans">
                  <p className="font-extrabold text-emerald-900 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Token {tenant.gatewayProvider.toUpperCase()} Ativo:
                  </p>
                  <p className="font-mono text-[8px] break-all select-all text-slate-800 font-extrabold">{cardToken || 'Carregando token...'}</p>
                </div>
              </div>
            )}

            {/* Dynamic visual representation for Boleto confirmation */}
            {form.paymentMethod === 'boleto' && (
              <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 text-center space-y-1.5">
                <span className="text-[9px] text-slate-700 uppercase tracking-wider block font-black">Boleto Bancário de Faturamento</span>
                
                <div className="p-1.5 bg-slate-50 rounded-md space-y-1 border border-slate-150">
                  {/* barcode graphic */}
                  <div className="h-6 bg-white border border-slate-250 flex items-center justify-around px-2 py-0.5 overflow-hidden">
                    {[1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 1, 4, 2, 1, 4, 2, 1, 3].map((w, idx) => (
                      <div 
                        key={idx} 
                        className="bg-black h-full shrink-0" 
                        style={{ width: `${w * 1}px` }} 
                      />
                    ))}
                  </div>
                  <p className="font-mono text-[8.5px] select-all break-all text-slate-900 font-extrabold">{boletoDigitavelCode}</p>
                </div>

                <div className="flex flex-col gap-1">
                  <button
                    onClick={copyBoletoText}
                    className="w-full bg-slate-100 hover:bg-slate-150 text-slate-900 font-bold py-1 px-2 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-300 text-[10px]"
                  >
                    <Copy className="w-3 h-3 text-slate-700" />
                    {copiedBoleto ? 'Código Copiado!' : 'Copiar Código'}
                  </button>
                  <a
                    href="https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-slate-900 hover:bg-black text-white font-bold py-1 px-2 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer text-[10px] uppercase text-center"
                  >
                    <Download className="w-3 h-3" />
                    Baixar PDF
                  </a>
                </div>
              </div>
            )}

            {/* LGPD Consent Form and Review summary breakdown */}
            <div className="bg-white p-2 rounded-md shadow-xs border border-slate-150 space-y-1.5">
              <span className="text-[9px] text-amber-805 font-bold uppercase tracking-wider block border-b border-slate-100 pb-0.5">
                Revisão do Faturamento & Consentimento
              </span>

              {/* Items in summary preview */}
              <div className="space-y-0.5 max-h-12 overflow-y-auto divide-y divide-slate-100 font-sans">
                {cart.map((item) => (
                  <div key={item.id} className="pt-0.5 first:pt-0 flex justify-between text-[9px] text-slate-700">
                    <span>{item.quantity}x {item.product.name} ({item.selectedSize})</span>
                    <span className="font-bold">R$ {(item.product.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
              </div>

              {/* Billing totals */}
              <div className="bg-slate-50 p-1.5 rounded text-[9px] space-y-0.5 font-sans border border-slate-100">
                <div className="flex justify-between text-slate-800 font-medium">
                  <span>Subtotal:</span>
                  <span>R$ {subtotal.toFixed(2).replace('.', ',')}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-800 font-bold">
                    <span>Desconto ({appliedCoupon.code}):</span>
                    <span>- R$ {discount.toFixed(2).replace('.', ',')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-800 font-medium">
                  <span>Frete calculado:</span>
                  <span>{localShippingCost === 0 ? 'Grátis' : `R$ ${localShippingCost.toFixed(2).replace('.', ',')}`}</span>
                </div>
                <div className="flex justify-between text-[9.5px] font-bold text-slate-950 border-t border-slate-200 pt-0.5 mt-0.5 font-display">
                  <span>Total Geral:</span>
                  <span className="text-amber-900 font-bold">R$ {total.toFixed(2).replace('.', ',')}</span>
                </div>
              </div>

              {/* Bloco Didático: Split de Liquidação Financeira (Pilar 4) */}
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-md p-1.5 space-y-0.5 font-sans">
                <span className="text-[8.5px] text-indigo-900 font-bold uppercase tracking-wider flex items-center gap-1">
                  <HelpCircle className="w-3 h-3 text-indigo-700 font-bold" />
                  Split de Liquidação SaaS (Pilar 4)
                </span>
                <p className="text-[8px] text-slate-700 font-medium leading-tight">
                  No gateway <strong className="text-indigo-950">{tenant.gatewayProvider.toUpperCase()}</strong>, o rateio de tarifas ativa:
                </p>
                <div className="grid grid-cols-2 gap-1 pt-0.5 text-[8.5px]">
                  <div className="bg-white p-0.5 px-1 rounded border border-indigo-50">
                     <span className="text-slate-700 block text-[6.5px] uppercase font-bold">Taxa Plataforma ({tenant.commissionRatePercent}%)</span>
                    <span className="font-bold text-red-600 font-mono">R$ {amountPlatformFee.toFixed(2).replace('.', ',')}</span>
                  </div>
                  <div className="bg-white p-0.5 px-1 rounded border border-indigo-50">
                    <span className="text-slate-700 block text-[6.5px] uppercase font-bold">Repasse Loja</span>
                    <span className="font-bold text-emerald-600 font-mono">R$ {amountTenantNet.toFixed(2).replace('.', ',')}</span>
                  </div>
                </div>
              </div>

              {/* LGPD explicit consent checkbox */}
              <label className="flex items-start gap-1.5 p-1 bg-amber-50/40 border border-amber-200 rounded cursor-pointer transition-colors hover:bg-amber-50/75 select-none text-[8.5px]">
                <input 
                  type="checkbox" 
                  checked={form.lgpdConsent}
                  onChange={(e) => updateField('lgpdConsent', e.target.checked)}
                  className="mt-0.5 h-3 w-3 rounded text-amber-600 focus:ring-amber-500 border-slate-350 cursor-pointer"
                  required
                />
                <div className="text-slate-700 text-[8px] leading-tight font-sans">
                  Aceito os <strong className="text-slate-950">Termos da loja {tenant.name}</strong>, autorizando o processamento de faturamento regulado pela LGPD Art. 7º (V).
                </div>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER ACTION BUTTONS */}
      <div className="bg-white/95 backdrop-blur-md border-t border-slate-150 px-2 py-1.5 sticky bottom-0 z-10">
        <div className="flex gap-1.5">
          {step > 1 && (
            <button
              onClick={() => setStep((step - 1) as any)}
              className="bg-slate-100 hover:bg-slate-150 text-slate-700 font-display font-medium py-1.5 px-2.5 rounded-md text-[9px] uppercase tracking-wider transition-all cursor-pointer border border-slate-200"
            >
              Voltar
            </button>
          )}

          <button
            onClick={step === 3 ? handleSubmitOrder : handleNextStep}
            disabled={step === 2 && isTokenizingCard}
            className={`flex-1 py-1.5 px-2.5 rounded-md font-display font-medium text-[9px] uppercase tracking-wider text-center flex items-center justify-center gap-1 w-full transition-all cursor-pointer shadow-sm ${
              form.paymentMethod === 'pix' && pixStatus === 'confirmed' && step === 3
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            {isTokenizingCard ? (
              <>Criptografando...</>
            ) : step === 3 ? (
              form.paymentMethod === 'pix' && pixStatus !== 'confirmed' ? (
                <>Aguardando PIX...</>
              ) : (
                <>Finalizar • R$ {total.toFixed(2).replace('.', ',')}</>
              )
            ) : (
              <>Continuar</>
            )}
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
