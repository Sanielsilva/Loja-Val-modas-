/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  Check, 
  Ticket, 
  Truck, 
  ArrowRight,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { CartItem, Coupon } from '../types';
import { COUPONS, SHIPPING_OPTIONS_BY_TENANT } from '../data/products';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  activeTenantId: string;
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onCheckout: (shippingCost: number, coupon: Coupon | null, cep: string) => void;
}

export default function CartDrawer({ 
  isOpen, 
  onClose, 
  cart, 
  activeTenantId,
  onUpdateQuantity, 
  onRemoveItem, 
  onCheckout 
}: CartDrawerProps) {
  const [cep, setCep] = useState('');
  const [shippingCalculated, setShippingCalculated] = useState(false);
  const [carriers, setCarriers] = useState<any[]>([]);
  const [selectedCarrierIdx, setSelectedCarrierIdx] = useState<number | null>(null);
  
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState(false);
  const [locationLabel, setLocationLabel] = useState('');
  const [isCepLoading, setIsCepLoading] = useState(false);

  // Limpa cálculos quando o Tenant muda
  useEffect(() => {
    setAppliedCoupon(null);
    setCouponSuccess(false);
    setCouponCode('');
    setShippingCalculated(false);
    setSelectedCarrierIdx(null);
    setCarriers([]);
    setCep('');
    setLocationLabel('');
  }, [activeTenantId]);

  // Recalculates subtotals
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const shippingCost = selectedCarrierIdx !== null && carriers[selectedCarrierIdx] ? carriers[selectedCarrierIdx].price : 0;
  
  const getDiscountAmount = () => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      return (subtotal * appliedCoupon.value) / 100;
    } else {
      // Fixed discount
      if (appliedCoupon.minSubtotal && subtotal < appliedCoupon.minSubtotal) {
        return 0;
      }
      return appliedCoupon.value;
    }
  };

  const discount = getDiscountAmount();
  const total = subtotal + shippingCost - discount;

  // React to Cep Input and auto-calculate
  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 8) value = value.substring(0, 8);
    // Apply CEP format 00000-000
    if (value.length > 5) {
      value = `${value.substring(0, 5)}-${value.substring(5)}`;
    }
    setCep(value);
    
    // Auto-calculate once fully typed 8 numeric numbers (9 characters with dash)
    const rawNumberLength = value.replace(/\D/g, '').length;
    if (rawNumberLength === 8) {
      const options = SHIPPING_OPTIONS_BY_TENANT(value, activeTenantId);
      setCarriers(options);
      setSelectedCarrierIdx(0); // select first (Expressa or PAC)
      setShippingCalculated(true);
      
      // Busca CEP via API (online)
      setIsCepLoading(true);
      setLocationLabel('');
      try {
        const res = await fetch(`https://viacep.com.br/ws/${value.replace(/\D/g, '')}/json/`);
        const data = await res.json();
        if (!data.erro && data.localidade && data.uf) {
           setLocationLabel(`${data.localidade} - ${data.uf}`);
        } else {
           setLocationLabel('CEP não encontrado online');
        }
      } catch (err) {
        setLocationLabel('Erro ao buscar online');
      } finally {
        setIsCepLoading(false);
      }
    } else {
      setShippingCalculated(false);
      setSelectedCarrierIdx(null);
      setLocationLabel('');
    }
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess(false);
    
    if (!couponCode.trim()) return;

    // Cupom estritamente amarrado ao Tenant ID do lojista ativo (Pilar 1 e 3)
    const findMatch = COUPONS.find(
      c => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.tenant_id === activeTenantId
    );
    
    if (findMatch) {
      if (findMatch.minSubtotal && subtotal < findMatch.minSubtotal) {
        setCouponError(`Min R$ ${findMatch.minSubtotal} para usar este cupom.`);
        return;
      }
      setAppliedCoupon(findMatch);
      setCouponSuccess(true);
    } else {
      setCouponError('Cupom inválido para esta loja parceira.');
      setCouponSuccess(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponSuccess(false);
    setCouponCode('');
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 bg-black/60 z-30 flex justify-end animate-fade-in font-sans">
      {/* Drawer Overlay backdrop closer */}
      <div 
        className="absolute inset-0 cursor-pointer" 
        onClick={onClose} 
      />

      {/* Cart Slider Box Dashboard container */}
      <div className="w-80 h-full bg-white relative flex flex-col shadow-2xl z-10 animate-slide-in">
        {/* Drawer Header */}
        <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <span className="font-display font-bold text-sm text-slate-900 tracking-wide uppercase">Seu Carrinho</span>
            <span className="text-[10px] text-slate-400 block">{cart.length} dobras de roupa selecionadas</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Items list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 divide-y divide-slate-100 space-y-3">
          {cart.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center text-slate-400 space-y-3">
              <Plus className="w-8 h-8 opacity-40 animate-pulse text-slate-600" />
              <div>
                <p className="font-semibold text-xs text-slate-800 uppercase">Carrinho Vazio</p>
                <p className="text-[10px] text-slate-500 mt-1 max-w-[200px] mx-auto">Explore nosso catálogo premium de alta costura e adicione as novidades estofadas.</p>
              </div>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="pt-3 first:pt-0 flex gap-3 items-start">
                {/* Thumbnail */}
                <div className="w-14 h-18 rounded-lg overflow-hidden border border-slate-150 bg-slate-100 shrink-0">
                  <img src={item.product.images[0]} alt={item.product.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </div>

                {/* Info summary */}
                <div className="flex-1 space-y-1">
                  <span className="font-display font-semibold text-xs text-slate-900 line-clamp-1">
                    {item.product.name}
                  </span>
                  <div className="flex flex-wrap gap-2 text-[9.5px]">
                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">Tamanho: {item.selectedSize}</span>
                    <span className="bg-slate-150 text-slate-700 px-1.5 py-0.5 rounded">Cor: {item.selectedColor}</span>
                  </div>
                  
                  {/* Prices & Controls */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold text-slate-950 font-display">
                      R$ {(item.product.price * item.quantity).toFixed(2).replace('.', ',')}
                    </span>
                    
                    {/* Controls */}
                    <div className="flex items-center border border-slate-200 rounded-md">
                      <button 
                        onClick={() => item.quantity > 1 ? onUpdateQuantity(item.id, item.quantity - 1) : onRemoveItem(item.id)}
                        className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-[10px] font-bold text-slate-800">{item.quantity}</span>
                      <button 
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="p-1 text-slate-400 hover:text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Remove button */}
                <button
                  onClick={() => onRemoveItem(item.id)}
                  className="p-1 text-slate-300 hover:text-red-600 transition-colors cursor-pointer"
                  title="Remover Item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Dynamic calculation fields (CEP, Coupons) */}
        {cart.length > 0 && (
          <div className="bg-slate-50 border-t border-slate-100 p-4 space-y-3.5 shrink-0 text-xs">
            {/* CEP Form & Dynamic Delivery calculation */}
            <div className="space-y-1.5">
              <label className="text-[11px] text-black font-black uppercase tracking-wider flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-amber-900" />
                Calcular Frete:
              </label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Insira CEP (00000-000)" 
                  value={cep}
                  onChange={handleCepChange}
                  className="bg-white border-2 border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-black focus:outline-none focus:border-amber-600 font-mono w-full"
                />
              </div>

              {locationLabel && (
                <div className="text-[10px] text-indigo-900 font-bold px-1 flex items-center gap-1">
                  {isCepLoading ? (
                    <span className="flex items-center gap-1 text-black"> Buscando localização... </span>
                  ) : (
                    <span className="flex items-center gap-1 text-black">
                      Entregando em: <strong className="text-black font-black">{locationLabel}</strong>
                    </span>
                  )}
                </div>
              )}

              {shippingCalculated ? (
                <div className="bg-white border border-slate-200 p-2 rounded-lg space-y-1 mt-1 cursor-default text-[10px]">
                  {carriers.map((c, idx) => (
                    <label key={c.id} className="flex items-center justify-between text-black font-semibold hover:bg-slate-100 py-1.5 px-2 rounded-md transition-colors cursor-pointer bg-white mb-1">
                      <div className="flex items-center gap-1.5">
                        <input 
                          type="radio" 
                          name="carrier" 
                          checked={selectedCarrierIdx === idx}
                          onChange={() => setSelectedCarrierIdx(idx)}
                          className="text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                        />
                        <span className="text-[11px] text-black font-bold ml-1">{c.carrier} ({c.days} dia{c.days > 1 ? 's' : ''})</span>
                      </div>
                      <span className="font-extrabold text-[11px] text-black">
                        {c.price === 0 ? 'Grátis' : `R$ ${c.price.toFixed(2).replace('.', ',')}`}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-black font-medium">Insira um CEP brasileiro válido para calcular o frete em tempo real.</p>
              )}
            </div>

            {/* Coupons Form */}
            <div className="space-y-1.5">
              <label className="text-[11px] text-black font-black uppercase tracking-wider flex items-center gap-1 font-display">
                <Ticket className="w-3.5 h-3.5 text-amber-900" />
                Cupom de Desconto:
              </label>
              
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-emerald-100 border border-emerald-300 text-emerald-800 px-2.5 py-1.5 rounded-lg text-xs font-bold leading-none animate-fade-in shadow-sm">
                  <span className="flex items-center gap-1 font-mono uppercase">
                    <Check className="w-3.5 h-3.5" /> {appliedCoupon.code} ATIVO
                  </span>
                  <button 
                    onClick={removeCoupon}
                    className="text-emerald-900 hover:text-red-700 underline text-[10px] cursor-pointer"
                  >
                    Excluir
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Ex: VAL10, SÊNIOR20"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-amber-600 font-mono w-full uppercase shadow-sm"
                  />
                  <button 
                    type="submit"
                    className="bg-slate-900 hover:bg-black text-white px-3 text-[10px] font-bold rounded-lg uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Aplicar
                  </button>
                </form>
              )}
              {couponError && (
                <p className="text-[10px] text-red-600 flex items-center gap-1 font-mono">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {couponError}
                </p>
              )}
              {couponSuccess && (
                <p className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium font-sans animate-fade-in">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  Cupom de {appliedCoupon?.value}% aplicado!
                </p>
              )}
            </div>
          </div>
        )}

        {/* Breakdown Summary and CTAs footer */}
        {cart.length > 0 && (
          <div className="bg-slate-900 p-4 border-t border-slate-800 text-white space-y-3 shrink-0 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 font-normal">
                <span>Subtotal:</span>
                <span className="font-display">R$ {subtotal.toFixed(2).replace('.', ',')}</span>
              </div>
              
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-400 font-normal">
                  <span className="flex items-center gap-1">Desconto ({appliedCoupon.code}):</span>
                  <span className="font-display">- R$ {discount.toFixed(2).replace('.', ',')}</span>
                </div>
              )}
              
              <div className="flex justify-between text-slate-300 font-normal">
                <span>Cálculo Frete:</span>
                <span className="font-display text-white">
                  {selectedCarrierIdx !== null ? (shippingCost === 0 ? 'Grátis' : `R$ ${shippingCost.toFixed(2).replace('.', ',')}`) : 'R$ 0,00'}
                </span>
              </div>
              
              <div className="flex justify-between text-sm font-bold text-white border-t border-slate-800 mt-1 pt-1.5">
                <span>Total Estimado:</span>
                <span className="font-display text-base text-amber-400">
                  R$ {total.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            <button
              onClick={() => onCheckout(shippingCost, appliedCoupon, cep)}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-semibold py-3 px-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transform active:scale-95 cursor-pointer transition-all w-full shadow-lg font-bold"
            >
              <span>Finalizar Compra</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
