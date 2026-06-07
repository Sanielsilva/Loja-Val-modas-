/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Star, 
  ArrowLeft, 
  ShoppingCart, 
  Sparkles, 
  ChevronRight, 
  ZoomIn, 
  Ruler, 
  Info,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';
import { Product } from '../types';
import Store3DShowcase from './Store3DShowcase';

interface ProductDetailsProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product, color: string, size: string) => void;
}

export default function ProductDetails({ product, onBack, onAddToCart }: ProductDetailsProps) {
  const [selectedColor, setSelectedColor] = useState(product.colors[0].name);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0]);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomEnabled, setZoomEnabled] = useState(false);
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({});
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState<'desc' | 'specs' | 'sizes' | 'none'>('desc');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    
    setZoomStyle({
      backgroundPosition: `${x}% ${y}%`,
      backgroundImage: `url(${product.images[selectedImageIdx]})`,
    });
  };

  const triggerAddToCart = () => {
    onAddToCart(product, selectedColor, selectedSize);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1500);
  };

  const getHexForColor = (name: string) => {
    return product.colors.find(c => c.name === name)?.hex || '#ccc';
  };

  return (
    <div className="flex-1 flex flex-col min-h-full bg-slate-50 relative overflow-hidden">
      {/* Target/Breadcrumbs header inside mobile app framing */}
      <div className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 py-3 flex items-center justify-between shrink-0">
        <button 
          onClick={onBack}
          className="p-1 rounded-full text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-display font-semibold text-xs text-slate-900 tracking-wider uppercase">
          {product.collection}
        </span>
        <div className="w-8"></div> {/* Spacer balance */}
      </div>

      {/* Main Core Content - Beautifully Scrollable */}
      <div className="flex-1 overflow-y-auto px-4 space-y-5 pt-3 pb-8 scrollbar-thin">
        {/* Gallery Section */}
        <div className="space-y-2">
          <div 
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setZoomEnabled(true)}
            onMouseLeave={() => setZoomEnabled(false)}
            onClick={() => setIsLightboxOpen(true)}
            className="w-full h-80 rounded-2xl overflow-hidden relative border border-slate-100 bg-slate-100 cursor-zoom-in group"
          >
            {/* Main view */}
            {zoomEnabled ? (
              <div 
                className="w-full h-full bg-cover scale-150 transition-transform duration-75"
                style={zoomStyle}
              />
            ) : (
              <img 
                src={product.images[selectedImageIdx]} 
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            )}
            
            {/* Promo label tag */}
            {product.originalPrice && (
              <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider shadow-sm">
                Oferta Especial
              </span>
            )}

            {/* Micro zoom prompt indicator */}
            <div className="absolute bottom-3 right-3 bg-black/50 text-white text-[10px] px-2 py-1 rounded-md backdrop-blur-sm pointer-events-none flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Passe o mouse para Zoom</span>
            </div>
          </div>

          {/* Carousel Thumbnails selector */}
          <div className="flex gap-2 justify-center">
            {product.images.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImageIdx(idx)}
                className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                  selectedImageIdx === idx ? 'border-tenant-primary scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`Thumb ${idx}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Information Header */}
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900 tracking-tight leading-snug">
            {product.name}
          </h1>
          
          <div className="flex items-center gap-3 mt-1 text-xs">
            {/* Star ratings */}
            <div className="flex items-center text-amber-500 font-bold">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="ml-1 text-[11px] text-slate-800">{product.rating}</span>
            </div>
            <span className="text-slate-400">({product.reviewsCount} avaliações)</span>
            <span className="bg-tenant-primary-10 text-tenant-primary px-1.5 py-0.5 rounded text-[10px] font-medium font-sans">
              Coleção {product.collection}
            </span>
          </div>

          {/* Pricing */}
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-xl font-bold font-display text-slate-950">
              R$ {product.price.toFixed(2).replace('.', ',')}
            </span>
            {product.originalPrice && (
              <>
                <span className="text-sm line-through text-slate-400 font-sans">
                  R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                </span>
                <span className="text-xs text-red-600 font-semibold">
                  ({Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Color Picker selection */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-800 uppercase tracking-wider block">
            Cor: <span className="font-normal text-slate-500">{selectedColor}</span>
          </span>
          <div className="flex gap-3">
            {product.colors.map((colorObj) => {
              const hex = colorObj.hex;
              const name = colorObj.name;
              const isSelected = selectedColor === name;
              return (
                <button
                  key={name}
                  onClick={() => setSelectedColor(name)}
                  className={`w-8 h-8 rounded-full border border-slate-300 relative flex items-center justify-center cursor-pointer transition-transform ${
                    isSelected ? 'scale-110 ring-2 ring-tenant-primary ring-offset-2' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={name}
                >
                  {isSelected && (
                    <Check className={`w-4 h-4 ${name === 'Off-White' || name === 'Off Creme' ? 'text-black' : 'text-white'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size Selection */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
            <span className="text-slate-800">Tamanho: <span className="font-normal text-slate-500">{selectedSize}</span></span>
            <button 
              onClick={() => setActiveAccordion('sizes')} 
              className="text-tenant-primary hover:opacity-85 flex items-center gap-1 cursor-pointer font-sans normal-case"
            >
              <Ruler className="w-3.5 h-3.5" />
              Guia de tamanhos
            </button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {product.sizes.map((size) => {
              const isSelected = selectedSize === size;
              return (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-10 h-10 rounded-lg text-sm text-center leading-10 border transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-tenant-primary border-tenant-primary text-white shadow-md font-black scale-105' 
                      : 'force-bg-white force-text-black force-border-black border-2 font-black shadow-xs hover:scale-105'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Accordions */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
          {/* Description */}
          <div className="border-b border-slate-150">
            <button
              onClick={() => setActiveAccordion(activeAccordion === 'desc' ? 'none' : 'desc')}
              className="w-full px-4 py-3 flex items-center justify-between font-display font-medium text-xs text-slate-800 uppercase tracking-wider bg-slate-50/50 hover:bg-slate-50 cursor-pointer"
            >
              <span>Descrição do Vestuário</span>
              <ChevronRight className={`w-4 h-4 transition-transform ${activeAccordion === 'desc' ? 'rotate-90' : ''}`} />
            </button>
            {activeAccordion === 'desc' && (
              <div className="px-4 py-3 text-xs leading-relaxed text-slate-600 bg-white animate-fade-in">
                {product.description}
              </div>
            )}
          </div>

          {/* Tech Specs */}
          <div className="border-b border-slate-150">
            <button
              onClick={() => setActiveAccordion(activeAccordion === 'specs' ? 'none' : 'specs')}
              className="w-full px-4 py-3 flex items-center justify-between font-display font-medium text-xs text-slate-800 uppercase tracking-wider bg-slate-50/50 hover:bg-slate-50 cursor-pointer"
            >
              <span>Especificações & Tecido</span>
              <ChevronRight className={`w-4 h-4 transition-transform ${activeAccordion === 'specs' ? 'rotate-90' : ''}`} />
            </button>
            {activeAccordion === 'specs' && (
              <div className="px-4 py-3 text-xs leading-relaxed text-slate-600 bg-white space-y-2 animate-fade-in font-sans">
                <p>
                  <strong className="text-slate-800">Tecido:</strong> {product.composition}
                </p>
                <p>
                  <strong className="text-slate-800">Cuidados:</strong> {product.washingInstructions}
                </p>
                <div className="flex gap-2 items-center text-[10.5px] text-tenant-primary bg-tenant-primary-10 p-2 rounded-lg border border-tenant-primary/10 mt-2">
                  <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>Costura reforçada de alta costura com acabamento em viés importado.</span>
                </div>
              </div>
            )}
          </div>

          {/* Sizings Tabela de Medidas */}
          <div>
            <button
              onClick={() => setActiveAccordion(activeAccordion === 'sizes' ? 'none' : 'sizes')}
              className="w-full px-4 py-3 flex items-center justify-between font-display font-black text-sm force-text-black uppercase tracking-wider force-bg-light hover:opacity-90 cursor-pointer border-y-2 force-border-black"
            >
              <span>Guia / Tabela de Medidas</span>
              <ChevronRight className={`w-4.5 h-4.5 force-text-black stroke-[3px] transition-transform ${activeAccordion === 'sizes' ? 'rotate-90' : ''}`} />
            </button>
            {activeAccordion === 'sizes' && (
              <div className="px-3 py-4 force-bg-white space-y-3.5 animate-fade-in border-t-2 force-border-black">
                <p className="text-sm force-text-black font-black font-sans leading-relaxed">
                  {product.category === 'sapatos' || product.sizingChart.every(r => r.bust === 'N/A')
                    ? '👟 CALÇADOS: Meça a palmilha de ponta a ponta do calcanhar ao dedão para obter sua numeração ideal:'
                    : '⚠️ FITA MÉTRICA: Mantenha a fita métrica rente ao corpo, sem apertar. Medidas em centímetros (cm):'}
                </p>
                <div className="overflow-x-auto border-2 force-border-black rounded-lg shadow-sm">
                  {product.category === 'sapatos' || product.sizingChart.every(r => r.bust === 'N/A') ? (
                    <table className="w-full text-left text-sm font-sans border-collapse">
                      <thead>
                        <tr className="force-bg-dark-header bg-black text-white font-black border-b-2 force-border-black">
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center text-amber-300 font-black border-r-2 force-border-black force-text-white bg-slate-950">Número</th>
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center font-black force-text-white bg-slate-950">Comprimento da Palmilha / Medida</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y-2 force-border-black">
                        {product.sizingChart.map((row) => {
                          const isRowSelected = selectedSize === row.size;
                          return (
                            <tr 
                              key={row.size} 
                              className={`transition-colors ${
                                isRowSelected 
                                  ? 'bg-amber-200 text-black font-black border-l-4 border-amber-600' 
                                  : 'force-text-black font-black force-bg-white hover:bg-slate-100'
                              }`}
                            >
                              <td className="p-3 border-r-2 force-border-black font-black text-sm text-center force-bg-light force-text-black">{row.size}</td>
                              <td className="p-3 font-black text-sm text-center force-text-black">{row.length}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-left text-sm font-sans border-collapse">
                      <thead>
                        <tr className="force-bg-dark-header bg-black text-white font-black border-b-2 force-border-black">
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center text-amber-300 font-black border-r-2 force-border-black force-text-white bg-slate-950">Tamanho</th>
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center font-black border-r-2 force-border-black force-text-white bg-slate-950">Busto</th>
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center font-black border-r-2 force-border-black force-text-white bg-slate-950">Cintura</th>
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center font-black border-r-2 force-border-black force-text-white bg-slate-950">Quadril</th>
                          <th className="p-3 text-xs md:text-sm uppercase tracking-wider text-center font-black force-text-white bg-slate-950">Comprimento</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y-2 force-border-black">
                        {product.sizingChart.map((row) => {
                          const isRowSelected = selectedSize === row.size;
                          return (
                            <tr 
                              key={row.size} 
                              className={`transition-colors ${
                                isRowSelected 
                                  ? 'bg-amber-200 text-black font-black border-l-4 border-amber-600' 
                                  : 'force-text-black font-black force-bg-white hover:bg-slate-100'
                              }`}
                            >
                              <td className="p-3 border-r-2 force-border-black font-black text-sm text-center force-bg-light force-text-black">{row.size}</td>
                              <td className="p-3 border-r-2 force-border-black font-black text-sm text-center force-text-black">{row.bust} cm</td>
                              <td className="p-3 border-r-2 force-border-black font-black text-sm text-center force-text-black">{row.waist} cm</td>
                              <td className="p-3 border-r-2 force-border-black font-black text-sm text-center force-text-black">{row.hips} cm</td>
                              <td className="p-3 font-black text-sm text-center force-text-black">{row.length} cm</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Interactive 3D Shop Showcase Visual */}
        <div className="mt-4 animate-fade-in shadow-xl hover:shadow-2xl transition-shadow duration-300">
          <Store3DShowcase productPrice={product.price} productName={product.name} />
        </div>

        {/* Extra security guarantees */}
        <div className="flex items-center gap-2 text-[10.5px] text-slate-500 bg-slate-100 p-2 rounded-xl mt-2 font-sans">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Troca grátis em até 7 dias e garantia de envio segurado Val Modas.</span>
        </div>
      </div>

      {/* Persistent Bottom Action Footer (Clean and non-overlapping bar) */}
      <div className="px-4 py-3 force-bg-white border-t-2 force-border-black shrink-0 z-10 shadow-lg">
        <button
          onClick={triggerAddToCart}
          className={`w-full py-3 px-4 rounded-xl font-display font-medium text-xs uppercase tracking-wider flex items-center justify-center gap-2 transform cursor-pointer transition-all duration-300 shadow-md ${
            addedAnimation 
              ? 'bg-emerald-600 scale-[0.98] text-white hover:bg-emerald-600' 
              : 'bg-slate-900 border border-slate-800 text-white hover:bg-black'
          }`}
        >
          {addedAnimation ? (
            <>
              <Check className="w-4 h-4" />
              Adicionado com Sucesso!
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              Adicionar ao Carrinho • R$ {product.price.toFixed(2).replace('.', ',')}
            </>
          )}
        </button>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center animate-fade-in-blur touch-none"
          onClick={() => setIsLightboxOpen(false)}
        >
          {/* Close button */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setIsLightboxOpen(false);
            }}
            className="absolute top-4 right-4 z-50 p-3 bg-white/10 hover:bg-white/20 active:bg-white/35 text-white rounded-full transition-all cursor-pointer backdrop-blur-md border border-white/15"
          >
            <X className="w-6 h-6 stroke-[2.5px]" />
          </button>

          {/* Image container */}
          <div 
            className="relative w-full max-w-lg max-h-[85vh] px-4 flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img 
              src={product.images[selectedImageIdx]} 
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl animate-scale-up-bounce"
            />
          </div>

          {/* Bottom subtitle info */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center text-white/90 font-display select-none pointer-events-none">
            <p className="text-sm font-bold tracking-tight">{product.name}</p>
            <p className="text-[10px] text-white/50 tracking-wider uppercase mt-1">Toque fora para descartar</p>
          </div>
        </div>
      )}

      {/* Local self-contained lightbox smooth zoom transitions */}
      <style>{`
        @keyframes lightboxFadeIn {
          from { opacity: 0; backdrop-filter: blur(0px); }
          to { opacity: 1; backdrop-filter: blur(8px); }
        }
        @keyframes lightboxScaleUp {
          from { transform: scale(0.93) translateY(10px); opacity: 0; }
          to { transform: scale(1) translateY(0); opacity: 1; }
        }
        .animate-fade-in-blur {
          animation: lightboxFadeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-scale-up-bounce {
          animation: lightboxScaleUp 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>
    </div>
  );
}
