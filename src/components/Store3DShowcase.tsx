/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ShoppingBag, Star, Heart, Flame, RefreshCw, Lightbulb, Trophy } from 'lucide-react';

interface Store3DShowcaseProps {
  productPrice: number;
  productName: string;
}

export default function Store3DShowcase({ productPrice, productName }: Store3DShowcaseProps) {
  // 3D Perspective Angles
  const [rotateY, setRotateY] = useState<number>(15);
  const [rotateX, setRotateX] = useState<number>(15);
  const [neonLights, setNeonLights] = useState<boolean>(true);
  const [activeGarment, setActiveGarment] = useState<'dress' | 'blouse' | 'skirt'>('dress');
  const [heartsCount, setHeartsCount] = useState<number>(3);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [interactivePower, setInteractivePower] = useState<boolean>(true);

  // Auto rotation loop
  useEffect(() => {
    if (!autoRotate) return;
    const interval = setInterval(() => {
      setRotateY((prev) => {
        const next = prev + 0.8;
        return next > 360 ? next - 360 : next;
      });
    }, 30);
    return () => clearInterval(interval);
  }, [autoRotate]);

  // Handle manual interaction mouse/tilt
  const containerRef = useRef<HTMLDivElement>(null);
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactivePower) return;
    if (autoRotate) setAutoRotate(false); // Pause auto-rotation when user actually moves mouse
    
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const xVal = e.clientX - left;
    const yVal = e.clientY - top;
    
    // Normalize weights to keep rotation elegant
    const yRotation = ((xVal - width / 2) / (width / 2)) * 35; 
    const xRotation = -((yVal - height / 2) / (height / 2)) * 35;
    
    setRotateY(yRotation);
    setRotateX(xRotation);
  };

  const handleMouseLeave = () => {
    if (interactivePower) {
      setAutoRotate(true); // Restart auto rotation when mouse leaves
    }
  };

  const triggerReaction = () => {
    setHeartsCount((prev) => prev + 1);
  };

  return (
    <div className="w-full bg-slate-900 border-2 border-black rounded-2xl p-4 text-white overflow-hidden shadow-2xl font-sans relative">
      {/* Decorative Golden Corner Badges */}
      <div className="absolute top-0 left-0 bg-amber-400 text-slate-950 text-[8px] font-black tracking-widest px-2 py-1 uppercase rounded-br-lg shadow-md z-10 flex items-center gap-1">
        <Trophy className="w-2.5 h-2.5" />
        Boutique 3D Realista
      </div>

      <div className="absolute top-0 right-0 bg-slate-950 text-amber-400 text-[8.5px] font-black tracking-wider px-2 py-1 round-bl-lg border-l border-b border-amber-400 z-10 flex items-center gap-1.5">
        <Sparkles className="w-2.5 h-2.5 animate-pulse text-amber-300" />
        Novidade Exclusiva!
      </div>

      <div className="mb-3 text-center pt-2">
        <h4 className="text-sm font-black text-white flex items-center justify-center gap-1.5 tracking-tight">
          🛍️ Vitrine Interativa Val Modas 3D
        </h4>
        <p className="text-[10px] text-slate-300 font-medium">
          Gire, ligue as luzes e mude as roupas para simular o look dos seus sonhos!
        </p>
      </div>

      {/* Modern 3D Stage Container */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="w-full h-56 relative bg-gradient-to-b from-slate-950 to-slate-850 rounded-xl overflow-hidden border border-slate-750 cursor-grab flex items-center justify-center select-none shadow-inner"
        style={{ perspective: '800px' }}
      >
        {/* Deep Perspective Grid Background */}
        <div 
          className="absolute inset-0 opacity-20 pointer-events-none transition-all duration-300" 
          style={{
            backgroundImage: `radial-gradient(circle, ${neonLights ? '#ec4899' : '#3b82f6'} 1px, transparent 1px)`,
            backgroundSize: '16px 16px',
            transform: 'translateZ(-100px) scale(1.5)',
          }}
        />

        {/* Dynamic Neon Lights Glow Header */}
        <div className="absolute top-4 inset-x-0 flex justify-center pointer-events-none z-10 transition-all duration-500">
          <div 
            className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest transition-all duration-500 flex items-center gap-1.5 ${
              neonLights 
                ? 'bg-pink-500/10 text-pink-300 border border-pink-500/40 shadow-[0_0_15px_rgba(236,72,153,0.4)] animate-pulse' 
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${neonLights ? 'bg-pink-400' : 'bg-slate-500'}`} />
            VAL MODAS BOUTIQUE
          </div>
        </div>

        {/* 3D Transform Object World Group */}
        <div 
          className="relative w-36 h-36 flex items-center justify-center transition-all duration-200"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          }}
        >
          {/* Cylinder Floor Pedestal Stage floor */}
          <div 
            className={`absolute bottom-[-10px] w-28 h-28 rounded-full border-2 transition-all duration-500 ${
              neonLights 
                ? 'border-pink-500 bg-pink-900/40 shadow-[0_0_20px_rgba(236,72,153,0.5)]' 
                : 'border-slate-750 bg-slate-800/80'
            }`}
            style={{
              transform: 'rotateX(90deg) translateZ(-15px)',
            }}
          />

          {/* Golden Target Focus Floor */}
          <div 
            className="absolute bottom-[-8px] w-20 h-20 rounded-full border border-amber-400/60 bg-amber-400/5 animate-ping pointer-events-none"
            style={{
              transform: 'rotateX(90deg) translateZ(-14px)',
              animationDuration: '3s'
            }}
          />

          {/* Interactive Mannequin Layer */}
          <div 
            className="absolute z-10 flex flex-col items-center justify-center transition-transform duration-300 pointer-events-none"
            style={{
              transform: 'translateZ(10px)',
            }}
          >
            {/* Mannequin hanger stand rod */}
            <div className="w-1 h-28 bg-gradient-to-b from-slate-350 to-slate-650 absolute bottom-[-4px] rounded-full z-0" />

            {/* Simulated 3D Garment Body Layer */}
            <div className="relative w-14 h-20 bg-transparent flex flex-col items-center top-[-10px] z-10">
              {/* Elegant Mannequin Head (Mirror Chrome sphere) */}
              <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-amber-400 via-amber-200 to-white shadow-[0_0_8px_rgba(245,158,11,0.5)] border border-amber-300 absolute top-[-16px] animate-bounce z-0" />

              {/* Garment Rendering based on selection */}
              <AnimatePresence mode="wait">
                {activeGarment === 'dress' && (
                  <motion.div
                    key="dress"
                    initial={{ scale: 0.8, opacity: 0, rotateY: 180 }}
                    animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                    exit={{ scale: 0.8, opacity: 0, rotateY: -180 }}
                    transition={{ type: 'spring', damping: 15 }}
                    className="w-full h-full flex flex-col items-center"
                  >
                    {/* Upper torso dress */}
                    <div className="w-10 h-10 bg-gradient-to-r from-amber-500 to-amber-600 rounded-t-xl relative shadow-md">
                      {/* V-Neck cut */}
                      <div className="absolute top-0 left-3 right-3 h-2 bg-slate-900 rounded-b-md" />
                      {/* Shoulder trims */}
                      <div className="absolute left-[-2px] top-1 w-2.5 h-1.5 bg-amber-400 rounded-full" />
                      <div className="absolute right-[-2px] top-1 w-2.5 h-1.5 bg-amber-400 rounded-full" />
                    </div>
                    {/* Flared premium skirt dress bottom */}
                    <div className="w-14 h-12 bg-gradient-to-b from-amber-600 via-pink-600 to-pink-750 rounded-b-2xl shadow-xl mt-[-1px] filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] clip-dress relative overflow-hidden" 
                      style={{ borderRadius: '0% 0% 100% 100% / 0% 0% 100% 100%' }}
                    >
                      {/* Interactive Neon seam lines */}
                      <div className={`absolute bottom-1 inset-x-2 h-0.5 animate-pulse rounded ${neonLights ? 'bg-pink-400 shadow-[0_0_6px_rgba(236,72,153,1)]' : 'bg-slate-700'}`} />
                      <div className="absolute top-2 left-2 w-1.5 h-1.5 bg-yellow-300 rounded-full animate-ping" />
                    </div>
                  </motion.div>
                )}

                {activeGarment === 'blouse' && (
                  <motion.div
                    key="blouse"
                    initial={{ scale: 0.8, opacity: 0, rotateY: 180 }}
                    animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                    exit={{ scale: 0.8, opacity: 0, rotateY: -180 }}
                    transition={{ type: 'spring', damping: 15 }}
                    className="w-full h-full flex flex-col items-center"
                  >
                    {/* Sleek executive top blouse */}
                    <div className="w-12 h-10 bg-gradient-to-r from-sky-400 to-indigo-650 rounded-t-2xl relative shadow-md">
                      <div className="absolute top-0 inset-x-4 h-1.5 bg-slate-900 rounded-b-full" />
                      {/* Stylish white cuffs or collar */}
                      <div className="absolute top-0 right-1 w-2 h-2 bg-white rounded-full" />
                    </div>
                    {/* Dark slim pants placeholder on mannequin */}
                    <div className="w-8 h-10 bg-slate-950 mt-1 rounded-sm border-t border-slate-800" />
                  </motion.div>
                )}

                {activeGarment === 'skirt' && (
                  <motion.div
                    key="skirt"
                    initial={{ scale: 0.8, opacity: 0, rotateY: 180 }}
                    animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                    exit={{ scale: 0.8, opacity: 0, rotateY: -180 }}
                    transition={{ type: 'spring', damping: 15 }}
                    className="w-full h-full flex flex-col items-center"
                  >
                    {/* Off shoulder crop top */}
                    <div className="w-10 h-7 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-t-lg relative shadow-md" />
                    {/* Flared rich pleated skirt */}
                    <div className="w-13 h-11 bg-gradient-to-b from-purple-500 to-indigo-700 mt-1 shadow-md"
                      style={{ clipPath: 'polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)' }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Floating 3D Star Overlay */}
          <div 
            className="absolute z-20 pointer-events-none"
            style={{
              transform: 'translate3d(35px, -30px, 30px)',
            }}
          >
            <Star className="w-5 h-5 text-amber-300 fill-current drop-shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-spin" style={{ animationDuration: '6s' }} />
          </div>

          {/* Floating 3D Percent Discount Tag */}
          <div 
            className="absolute z-20 pointer-events-none"
            style={{
              transform: 'translate3d(-35px, 20px, 20px)',
            }}
          >
            <div className={`px-1.5 py-0.5 rounded text-[8px] font-black text-white flex items-center gap-0.5 animate-bounce shadow-md ${neonLights ? 'bg-pink-500 shadow-pink-500/50' : 'bg-slate-750'}`}>
              <Flame className="w-2.5 h-2.5 text-white fill-current" />
              HOT!
            </div>
          </div>

          {/* Floating price indicator */}
          <div 
            className="absolute z-20 pointer-events-none font-black text-xs px-2 py-1 bg-black/80 rounded border border-amber-400/50"
            style={{
              transform: 'translate3d(0px, 50px, 40px)',
            }}
          >
            R$ {productPrice.toFixed(2).replace('.', ',')}
          </div>
        </div>

        {/* Dynamic Flying Hearts / Reaction Particles Burst */}
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1 pointer-events-auto z-15">
          <button 
            onClick={triggerReaction}
            className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-900 border-2 border-black rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95 shadow-md active:shadow-[0_1px_2px_rgba(0,0,0,1)] transition-all"
            title="Dar Amei"
          >
            ❤️ Amar Looks ({heartsCount})
          </button>
        </div>

        {/* Dynamic star emitters in corner */}
        <AnimatePresence>
          {Array.from({ length: Math.min(heartsCount, 12) }).map((_, i) => (
            <motion.div
              key={`heart-float-${i}`}
              initial={{ opacity: 0, y: 150, x: (i % 2 === 0 ? 30 : -35) + (Math.sin(i) * 15), scale: 0.2 }}
              animate={{ opacity: [0, 1, 1, 0], y: [140, 20, -50], scale: [0.3, 1.2, 0.8], rotate: [0, i * 15] }}
              transition={{ duration: 3.5, ease: 'easeOut', repeat: Infinity, repeatDelay: i * 0.4 }}
              className="absolute pointer-events-none text-rose-500 drop-shadow-md z-25 text-base"
            >
              ❤️
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Interactive Controls Bar */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        
        {/* LIGHTS TOGGLE */}
        <button
          onClick={() => setNeonLights(!neonLights)}
          className={`flex flex-col items-center justify-center p-1.5 rounded-xl border-2 border-slate-950 font-black text-[9px] uppercase tracking-wide transition-all cursor-pointer ${
            neonLights 
              ? 'bg-amber-400 text-slate-950 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-750'
          }`}
        >
          <Lightbulb className={`w-3.5 h-3.5 ${neonLights ? 'stroke-[3px]' : ''}`} />
          <span>Luzes {neonLights ? 'Ligadas' : 'Deslig.'}</span>
        </button>

        {/* ROTATE SLIDER (Double duty with Auto-rotate toggle) */}
        <button
          onClick={() => {
            setAutoRotate(!autoRotate);
            setInteractivePower(true);
          }}
          className={`flex flex-col items-center justify-center p-1.5 rounded-xl border-2 border-slate-950 font-black text-[9px] uppercase tracking-wide transition-all cursor-pointer ${
            autoRotate 
              ? 'bg-emerald-500 text-slate-950 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)] font-black animate-pulse'
              : 'bg-slate-800 text-slate-400 hover:bg-slate-750'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin stroke-[3px]' : ''}`} style={{ animationDuration: '4s' }} />
          <span>Girar {autoRotate ? 'Automático' : 'Manual'}</span>
        </button>

        {/* CLICKABLE hanger dresses indicator */}
        <div className="flex bg-slate-850 border border-slate-700 rounded-xl overflow-hidden p-0.5 justify-around items-center">
          <button
            onClick={() => setActiveGarment('dress')}
            className={`w-7 h-7 rounded-lg text-[10px] font-black cursor-pointer transition-all flex items-center justify-center ${
              activeGarment === 'dress' ? 'bg-amber-400 text-slate-950 font-black scale-105' : 'text-slate-200 hover:bg-slate-750'
            }`}
            title="Vestido Festa"
          >
            👗
          </button>
          <button
            onClick={() => setActiveGarment('blouse')}
            className={`w-7 h-7 rounded-lg text-[10px] font-black cursor-pointer transition-all flex items-center justify-center ${
              activeGarment === 'blouse' ? 'bg-amber-400 text-slate-950 font-black scale-105' : 'text-slate-200 hover:bg-slate-750'
            }`}
            title="Blusa Executiva"
          >
            👚
          </button>
          <button
            onClick={() => setActiveGarment('skirt')}
            className={`w-7 h-7 rounded-lg text-[10px] font-black cursor-pointer transition-all flex items-center justify-center ${
              activeGarment === 'skirt' ? 'bg-amber-400 text-slate-950 font-black scale-105' : 'text-slate-200 hover:bg-slate-750'
            }`}
            title="Saia Moderna"
          >
            🩰
          </button>
        </div>
      </div>
      
      {/* 3D Model Manual Slider Control for precise orientation */}
      <div className="mt-2.5 flex items-center gap-2 bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
        <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-wider shrink-0">Ajuste 3D Manual:</span>
        <input 
          type="range" 
          min="-90" 
          max="90" 
          value={Math.round(rotateY) % 360}
          onChange={(e) => {
            setRotateY(Number(e.target.value));
            setAutoRotate(false); // Stop auto rotate during slider tune
          }}
          className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-400"
        />
        <span className="text-[8.5px] font-mono font-black text-amber-300 shrink-0 w-8 text-right">{Math.round(rotateY)}°</span>
      </div>
    </div>
  );
}
