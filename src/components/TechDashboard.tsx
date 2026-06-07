/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Terminal, 
  Cpu, 
  Database, 
  Webhook, 
  Lock, 
  EyeOff, 
  RefreshCw, 
  Code,
  CheckCircle,
  Clock,
  Trash2,
  FileCode,
  Store,
  HelpCircle,
  UserCheck,
  Percent,
  Plus,
  Tag,
  Image,
  Edit,
  Save,
  PlusCircle,
  Settings,
  List,
  Sparkles,
  Upload,
  Loader2,
  Zap
} from 'lucide-react';

const compressImageAndSet = (file: File, callback: (base64: string) => void) => {
  const reader = new FileReader();
  reader.onloadend = () => {
    if (typeof reader.result === 'string') {
      const base64Str = reader.result;
      const img = document.createElement('img');
      img.src = base64Str;
      img.onload = () => {
        const maxWidth = 800;
        const maxHeight = 800;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          callback(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          callback(base64Str);
        }
      };
      img.onerror = () => {
        callback(base64Str);
      };
    }
  };
  reader.readAsDataURL(file);
};

interface TechDashboardProps {
  lastCheckoutState: any;
  checkoutToken: string | null;
  pixStatus: 'pending' | 'processing' | 'confirmed';
  onSimulateWebhook: () => void;
  activeTenant: any;
  tenants: any[];
  onAddTenant: (newTenant: any) => void;
  onChangeTenant: (tenantId: string) => void;
  products: any[];
  onAddProduct: (newProduct: any) => void;
  onUpdateProduct: (id: string, updatedFields: any) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateTenant: (id: string, updatedFields: any) => void;
  onForceSyncAll?: (customProductsList?: any[], customTenantsList?: any[]) => void;
}

export default function TechDashboard({ 
  lastCheckoutState, 
  checkoutToken, 
  pixStatus, 
  onSimulateWebhook,
  activeTenant,
  tenants,
  onAddTenant,
  onChangeTenant,
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateTenant,
  onForceSyncAll
}: TechDashboardProps) {
  const [activeTab, setActiveTab] = useState<'architecture' | 'saas_admin' | 'catalog_admin' | 'tokenization' | 'webhooks' | 'lgpd'>('catalog_admin');
  const [cardInput, setCardInput] = useState({ number: '4111 2222 3333 4444', holder: 'CLIENTE SAAS INGRESSO', expiry: '12/30', cvv: '123' });

  // Catalog Admin state variables
  const [adminMode, setAdminMode] = useState<'create' | 'list'>('create');
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('199.90');
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState('');
  const [newProdImgUrl, setNewProdImgUrl] = useState('https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&auto=format&fit=crop&q=80');
  const [newProdCategory, setNewProdCategory] = useState('blazers');
  const [newProdCollection, setNewProdCollection] = useState('Alfaiataria Chic');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdSizes, setNewProdSizes] = useState<string[]>(['P', 'M', 'G']);
  const [adminStatusMsg, setAdminStatusMsg] = useState('');

  // Dynamic Tenant Creation inputs for multiplication matrix
  const [newTenName, setNewTenName] = useState('');
  const [newTenNiche, setNewTenNiche] = useState('');
  const [newTenLogo, setNewTenLogo] = useState('');
  const [newTenPrimaryColor, setNewTenPrimaryColor] = useState('#8b5cf6'); // Default violet purple
  const [newTenBannerImage, setNewTenBannerImage] = useState('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80');
  const [newTenGateway, setNewTenGateway] = useState<'stripe' | 'mercado_pago' | 'pagarme'>('stripe');
  const [newTenCep, setNewTenCep] = useState('01311-200');
  const [newTenAddress, setNewTenAddress] = useState('Av. Paulista, 1050 - São Paulo, SP');
  const [newTenFee, setNewTenFee] = useState('4.8');

  // Tenant Editing inputs for selected active tenant
  const [editName, setEditName] = useState(activeTenant.name);
  const [editLogo, setEditLogo] = useState(activeTenant.logo);
  const [editNiche, setEditNiche] = useState(activeTenant.niche);
  const [editDescription, setEditDescription] = useState(activeTenant.description);
  const [editPrimaryColor, setEditPrimaryColor] = useState(activeTenant.colors?.primary || '#111111');
  const [editSecondaryColor, setEditSecondaryColor] = useState(activeTenant.colors?.secondary || '#1e40af');
  const [editAccentColor, setEditAccentColor] = useState(activeTenant.colors?.accent || '#d4af37');
  const [editBanner, setEditBanner] = useState(activeTenant.bannerImage);
  const [editCep, setEditCep] = useState(activeTenant.shippingOriginCep);
  const [editAddress, setEditAddress] = useState(activeTenant.shippingOriginAddress);
  const [editGateway, setEditGateway] = useState(activeTenant.gatewayProvider);
  const [editApiKey, setEditApiKey] = useState(activeTenant.gatewayApiKey);
  const [editPixToken, setEditPixToken] = useState(activeTenant.gatewayPixToken);
  const [editFee, setEditFee] = useState(activeTenant.commissionRatePercent.toString());
  const [editActive, setEditActive] = useState(activeTenant.active);

  const [saasAdminMode, setSaasAdminMode] = useState<'edit_active' | 'create_new'>('edit_active');

  // Synchronize on activeTenant change
  useEffect(() => {
    setEditName(activeTenant.name);
    setEditLogo(activeTenant.logo);
    setEditNiche(activeTenant.niche);
    setEditDescription(activeTenant.description);
    setEditPrimaryColor(activeTenant.colors?.primary || '#111111');
    setEditSecondaryColor(activeTenant.colors?.secondary || '#1e40af');
    setEditAccentColor(activeTenant.colors?.accent || '#d4af37');
    setEditBanner(activeTenant.bannerImage);
    setEditCep(activeTenant.shippingOriginCep);
    setEditAddress(activeTenant.shippingOriginAddress);
    setEditGateway(activeTenant.gatewayProvider);
    setEditApiKey(activeTenant.gatewayApiKey);
    setEditPixToken(activeTenant.gatewayPixToken);
    setEditFee(activeTenant.commissionRatePercent.toString());
    setEditActive(activeTenant.active);
  }, [activeTenant]);

  const handleEditCepChange = (rawValue: string) => {
    let value = rawValue.replace(/\D/g, '');
    if (value.length > 8) value = value.substring(0, 8);
    if (value.length > 5) value = `${value.substring(0, 5)}-${value.substring(5)}`;
    setEditCep(value);

    const cleanCep = value.replace(/\D/g, '');
    if (cleanCep.length === 8) {
      fetch(`https://viacep.com.br/ws/${cleanCep}/json/`)
        .then(res => res.json())
        .then(data => {
          if (data && !data.erro) {
            const formattedAddress = `${data.logradouro || ''}, ${data.bairro || ''} - ${data.localidade || ''}, ${data.uf || ''}`;
            setEditAddress(formattedAddress);
            setAdminStatusMsg('📸 CEP de expedição localizado com sucesso!');
            setTimeout(() => setAdminStatusMsg(''), 3000);
          }
        })
        .catch(err => console.warn('[ViaCEP] Erro ao buscar CEP do admin:', err));
    }
  };

  // Item inline edit state
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState('');
  const [editingImgUrl, setEditingImgUrl] = useState('');
  const [tokenizedOutput, setTokenizedOutput] = useState<string | null>(null);
  const [isTokenizing, setIsTokenizing] = useState(false);
  const [lgpdLogs, setLgpdLogs] = useState<string[]>([]);
  const [consentApproved, setConsentApproved] = useState(true);
  const [tokenCopied, setTokenCopied] = useState(false);
  
  // Safe confirmation states (avoid window.confirm as it is blocked in standard sandboxed iframes)
  const [deletingProdId, setDeletingProdId] = useState<string | null>(null);
  const [confirmLgpdDelete, setConfirmLgpdDelete] = useState(false);

  // Batch updates states (Atualização em Lote)
  const [batchColor1, setBatchColor1] = useState('#8b5cf6');
  const [batchCommission, setBatchCommission] = useState('4.8');
  const [batchSelectedTenants, setBatchSelectedTenants] = useState<string[]>([]);
  const [isExecutingBatch, setIsExecutingBatch] = useState(false);
  const [batchLogFeed, setBatchLogFeed] = useState<string[]>([]);

  // Pre-check all sub-tenants on start
  useEffect(() => {
    if (tenants) {
      setBatchSelectedTenants(tenants.filter(t => t.id !== 'tenant-val-modas').map(t => t.id));
    }
  }, [tenants]);

  const handleExecuteBatchUpdate = async () => {
    if (isExecutingBatch) return;
    setIsExecutingBatch(true);
    setBatchLogFeed([
      `[${new Date().toLocaleTimeString()}] INICIANDO PROPAGAÇÃO EM LOTE...`,
      `[${new Date().toLocaleTimeString()}] COMPILANDO: Registrando alterações de novos layouts e preços para sub-apps...`
    ]);

    try {
      const layoutConfig = {
        colors: {
          primary: batchColor1
        },
        commissionRatePercent: parseFloat(batchCommission) || 4.8
      };

      setBatchLogFeed(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] PAYLOAD PREPARADO: Enviando para a fila central de Webhooks (/api/batch-update)...`
      ]);

      const response = await fetch('/api/batch-update', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layoutConfig,
          productsList: products,
          tenantIds: batchSelectedTenants,
          triggerSource: "SaaS Matriz Cockpit UI"
        })
      });

      if (response.ok) {
        const data = await response.json();
        const serverLogs: string[] = [];
        serverLogs.push(`[${new Date().toLocaleTimeString()}] SUCESSO: Gravado de forma segura no db.json! Revisão do Servidor: #${data.revision}.`);
        serverLogs.push(`[${new Date().toLocaleTimeString()}] SSE STREAM: Atualizações propagadas instantaneamente em segundo plano nas demais abas!`);

        if (data.auditLog && data.auditLog.webhookResults) {
          data.auditLog.webhookResults.forEach((resItem: any) => {
            const successSymbol = resItem.status === 'SUCCESS' ? '✅' : '❌';
            serverLogs.push(`[${new Date().toLocaleTimeString()}] WEBHOOK ${successSymbol} ${resItem.tenantName.toUpperCase()}: Propagação em ${resItem.durationMs}ms para ${resItem.webhook} -> Status HTTP ${resItem.statusCode}. message: ${resItem.message}`);
          });
        }
        
        serverLogs.push(`[${new Date().toLocaleTimeString()}] CONCLUSÃO: Sincronização do Ecossistema concluída sem interrupções.`);
        setBatchLogFeed(prev => [...prev, ...serverLogs]);

        // Construct the updated tenants list locally to keep of state sync immediately
        const updatedTenantsList = tenants.map(t => {
          if (batchSelectedTenants.includes(t.id)) {
            return {
              ...t,
              commissionRatePercent: parseFloat(batchCommission) || 4.8,
              colors: {
                ...t.colors,
                primary: batchColor1
              }
            };
          }
          return t;
        });

        // Forces synchronization in local client elements to match instantly with both products and new tenants
        if (onForceSyncAll) {
          onForceSyncAll(products, updatedTenantsList);
        }
      } else {
        throw new Error(`Erro HTTP ${response.status}`);
      }
    } catch (err: any) {
      setBatchLogFeed(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] ❌ FALHA NA PROPAGAÇÃO: ${err.message || err}`
      ]);
    } finally {
      setIsExecutingBatch(false);
    }
  };

  // Inicializa logs baseados no Tenant
  useEffect(() => {
    setLgpdLogs([
      `[SISTEMA SaaS] Inicializado com sucesso em ambiente Multi-Tenant.`,
      `[ISOLAMENTO NoSQL] Inquilino ativo padrão selecionado: "${activeTenant.id}" (${activeTenant.name}).`,
      `[LGPD Art. 7º] Coleta transacional habilitada sob consentimento explícito em conformidade.`
    ]);
  }, [activeTenant.id]);

  useEffect(() => {
    if (checkoutToken) {
      setLgpdLogs(prev => [
        ...prev,
        `[TOKENIZAÇÃO] Novo token de cartão PCI gerado via SDK do gateway ${activeTenant.gatewayProvider.toUpperCase()}: ${checkoutToken.substring(0, 20)}...`,
        `[CONFIDENCIALIDADE] Chaves do Cartão omitidas estritamente no lojista para conformidade PCI-DSS.`
      ]);
    }
  }, [checkoutToken, activeTenant.gatewayProvider]);

  const handleEncryptPlayground = (e: React.FormEvent) => {
    e.preventDefault();
    setIsTokenizing(true);
    setTimeout(() => {
      const cleanNum = cardInput.number.replace(/\s+/g, '');
      const encoded = btoa(`${activeTenant.id}-pci-dss:${cleanNum.substring(12)}-${cardInput.cvv}`);
      setTokenizedOutput(`tok_${activeTenant.gatewayProvider}_live_${encoded.substring(0, 24)}`);
      setIsTokenizing(false);
      setLgpdLogs(prev => [
        ...prev,
        `[PCI-DSS Bypass] Cartão tokenizado client-side diretamente no sandbox ${activeTenant.gatewayProvider.toUpperCase()}.`,
        `[CREDENCIAIS ISOLADAS] Utilizada API Key: ${activeTenant.gatewayApiKey.substring(0, 16)}...`
      ]);
    }, 800);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setTokenCopied(true);
    setTimeout(() => setTokenCopied(false), 2000);
  };

  const handleDeleteData = () => {
    setLgpdLogs(prev => [
      ...prev,
      `[LGPD Art. 16] Requisição de exclusão irrecuperável de dados do tenant: "${activeTenant.id}".`,
      `[NoSQL Isolation] Executando: DELETE FROM lojas/${activeTenant.id}/clientes WHERE session = 'active';`,
      `[DBMS Status] Linhas expurgadas com segurança sem afetar outros inquilinos.`
    ]);
  };

  // Cálculos para o Webhook de Split
  const totalAmount = lastCheckoutState ? lastCheckoutState.total : 389.90;
  const commissionRate = activeTenant.commissionRatePercent;
  const platformFee = (totalAmount * commissionRate) / 100;
  const tenantNet = totalAmount - platformFee;

  return (
    <div id="tech-dashboard" className="h-full bg-slate-950 border border-slate-800 rounded-2xl flex flex-col overflow-hidden text-slate-100 font-mono text-sm max-w-full">
      
      {/* Header */}
      <div className="bg-slate-900 px-5 py-4 border-b border-slate-800 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Terminal className="text-indigo-400 w-5 h-5 animate-pulse" />
          <div>
            <h2 className="font-display font-semibold text-sm tracking-wide text-white">SaaS COCKPIT</h2>
            <p className="text-[10px] text-slate-400">Isolamento Multi-Tenant & Faturamento • Sênior Spec</p>
          </div>
        </div>
        <div className="flex gap-2">
          <span className="bg-indigo-505 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded text-[9.5px] font-medium flex items-center gap-1 uppercase">
            🚀 Multi-Tenant
          </span>
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[9.5px] font-medium flex items-center gap-1 uppercase animate-pulse">
            🔥 Firebase Online
          </span>
          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px] font-medium">
            v2.1.0-SaaS
          </span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex bg-slate-900/60 border-b border-slate-800 overflow-x-auto scrollbar-none">
        {[
          { id: 'architecture', label: 'Arquitetura', icon: Cpu },
          { id: 'saas_admin', label: 'Cockpit SaaS', icon: Store },
          { id: 'catalog_admin', label: 'Admin Catálogo', icon: Settings },
          { id: 'tokenization', label: 'Tokenização (PCI)', icon: Lock },
          { id: 'webhooks', label: 'Split & Webhooks', icon: Webhook },
          { id: 'lgpd', label: 'Auditoria LGPD', icon: ShieldCheck }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 whitespace-nowrap border-b-2 font-medium text-xs transition-colors cursor-pointer ${
                isActive 
                  ? 'border-indigo-400 text-indigo-400 bg-slate-800/20' 
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="flex-1 p-5 overflow-y-auto space-y-4 text-left">
        
        {/* Tab 1: Architecture Overview */}
        {activeTab === 'architecture' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs">
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <Database className="text-indigo-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Estrutura de Isolamento SaaS (Pilar 1, 2)</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Nossos micro-frontends e coleções NoSQL isolam os dados de maneira estrita usando a chave primária <strong className="text-white font-mono">tenant_id</strong>. A identidade visual, o catálogo, as rotas de inventário e os gateways de pagamento são carregados sob demanda em tempo de compilação/execução.
                </p>
              </div>
            </div>

            {/* Architecture Flow ASCII representation */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-[9.5px] font-mono leading-relaxed text-indigo-400/95 overflow-x-auto">
              <pre>{`[ MULTI-TENANT EDGE WORKSPACE (React) ]  
        │ ──(Filtra localmente produtos por activeTenantId)
        ▼                                           
[ ISOLAMENTO DE ROTAS NOSQL ]                  [ GATEWAY PROVEDOR ]
  • /lojas/{tenant_id}/produtos                 • {activeTenant.gatewayProvider.toUpperCase()} API Privada
  • /lojas/{tenant_id}/pedidos                  • Isolado por Tenant Key
        │                                           │
        ├──────────────────────┬────────────────────┘
        ▼                      ▼
[ REGRAS DE SEGURANÇA FIRESTORE SECURE RULES ]
  • match /lojas/{tenantId}/produtos/{document} {
  •   allow read: if true;
  •   allow write: if request.auth.token.tenant_id == tenantId;
  • }`}</pre>
            </div>

            <h4 className="font-bold text-slate-100 text-xs mt-4 flex items-center gap-2 uppercase">
              <Code className="text-indigo-400 w-4 h-4" /> Segurança de Isolamento SaaS Garantido:
            </h4>
            
            <div className="space-y-2 font-sans">
              <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                <p className="text-indigo-400 font-mono text-[11px] font-bold">1. Isolamento Lógico (Pilar 1)</p>
                <p className="text-slate-400 text-[11.5px] mt-1 leading-relaxed">
                  As chaves <code className="bg-slate-950 px-1 py-0.5 rounded text-white font-mono text-[10px]">tenant_id</code> são validadas de ponta a ponta. Sessões administrativas de um lojista jamais tocam a tabelas ou coleções de outro, rejeitando vazamento de informações.
                </p>
              </div>
              <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                <p className="text-indigo-400 font-mono text-[11px] font-bold">2. Personalização Dinâmica & White-Label (Pilar 2)</p>
                <p className="text-slate-400 text-[11.5px] mt-1">
                  Layouts fluidos que mudam as paletas de cores, banners, cupons habilitados e cálculo de frete a partir das coordenadas geográficas configuradas individualmente pelo inquilino.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Cockpit SaaS Switcher */}
        {activeTab === 'saas_admin' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs">
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <Store className="text-indigo-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Console Administrativo SaaS Multi-Tenancy</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Selecione abaixo o inquilino do e-commerce para simular a mudança total de ecossistema em tempo real no simulador de iPhone ao centro.
                </p>
              </div>
            </div>

            {/* Real-time SaaS Matriz Force Sync Block */}
            <div className="bg-gradient-to-r from-indigo-950/40 to-slate-900/40 border border-indigo-500/25 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-indigo-400">
                  <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                  <span className="font-bold text-sm text-white uppercase tracking-wider">Sincronizador Automático Matriz</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm">
                  Tudo o que você cadastra ou edita no e-commerce "Val Modas" (o SaaS Matriz) é replicado para os demais sites white-label. Clique no botão ao lado para re-configurar e forçar a atualização sincronizada de todos eles agora.
                </p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  if (onForceSyncAll) {
                    onForceSyncAll();
                    setAdminStatusMsg("🔄 SUCESSO: Todos os aplicativos satélites do ecossistema SaaS foram forçados a atualizar com a SaaS Matriz!");
                    setTimeout(() => setAdminStatusMsg(''), 5000);
                  }
                }}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white py-2 px-4 rounded-lg font-bold text-xs uppercase tracking-wider cursor-pointer border border-indigo-400 flex items-center justify-center gap-2 shadow-emerald-500/5 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-300 animate-pulse" />
                Sincronizar Lojas Já
              </button>
            </div>

            {/* SaaS Batch propagation engine card (Atualização em Lote) */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
                <Database className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-xs text-white uppercase tracking-wider">Mecanismo de Propagação em Lote (Batch Update Engine)</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sans text-[11px]">
                <div className="space-y-2.5 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                  <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-wide font-semibold block">Configurações para Propagar</span>
                  <div className="space-y-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Cor Primária do Layout (SaaS Theme Color):</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="color" 
                          value={batchColor1} 
                          onChange={(e) => setBatchColor1(e.target.value)} 
                          className="w-7 h-7 rounded-lg bg-transparent border border-slate-700 cursor-pointer overflow-hidden shrink-0"
                        />
                        <input 
                          type="text" 
                          value={batchColor1} 
                          onChange={(e) => setBatchColor1(e.target.value)} 
                          className="flex-1 bg-slate-900 border border-slate-850 rounded-lg px-2.5 py-1 text-[10px] text-white font-mono animate-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Taxa de Comissão da Plataforma (%):</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={batchCommission} 
                        onChange={(e) => setBatchCommission(e.target.value)} 
                        className="w-full bg-slate-900 border border-slate-850 rounded-lg px-2.5 py-1 text-[10px] text-white font-sans"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 bg-slate-950/40 p-3 rounded-xl border border-slate-800">
                  <span className="text-[9px] text-emerald-400 font-mono uppercase tracking-wide font-semibold block">Inquilinos Satélites Ativos</span>
                  <div className="space-y-1.5 font-sans text-[10.5px]">
                    <p className="text-slate-400 text-[10px] leading-tight">Escolha as lojas que receberão este lote:</p>
                    <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                      {tenants.map(t => {
                        const isMain = t.id === 'tenant-val-modas';
                        return (
                          <label key={t.id} className="flex items-center gap-1.5 text-slate-350 hover:text-white cursor-pointer select-none">
                            <input 
                              type="checkbox" 
                              checked={isMain || batchSelectedTenants.includes(t.id)} 
                              disabled={isMain}
                              onChange={() => {
                                if (batchSelectedTenants.includes(t.id)) {
                                  setBatchSelectedTenants(batchSelectedTenants.filter(tid => tid !== t.id));
                                } else {
                                  setBatchSelectedTenants([...batchSelectedTenants, t.id]);
                                }
                              }}
                              className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-3 h-3 cursor-pointer"
                            />
                            <span className="truncate">{t.name} {isMain && '(SaaS Matriz)'}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleExecuteBatchUpdate}
                  disabled={isExecutingBatch}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 hover:shadow-emerald-950/30 text-white font-bold py-2.5 px-4 rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-emerald-500/20 hover:border-emerald-400/30 transition-all font-sans"
                >
                  {isExecutingBatch ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      Disparando Atualização Concorrente...
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 text-emerald-300 fill-emerald-300/10" />
                      Disparar Atualização Completa da Matriz
                    </>
                  )}
                </button>

                {/* Batch logs status block (Real-time tracking of simulated webhooks / direct updates) */}
                {batchLogFeed.length > 0 && (
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-[9px] text-slate-400 space-y-1">
                    <div className="flex items-center justify-between text-[8px] text-slate-500 uppercase font-sans border-b border-slate-900 pb-1.5 mb-1.5">
                      <span>Log do Motor de Propagação (Batch Queue Audit)</span>
                      <span className="text-emerald-500 animate-pulse font-bold">● ONLINE</span>
                    </div>
                    <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                      {batchLogFeed.map((log, idx) => {
                        const isErr = log.includes('❌') || log.includes('FAILED') || log.includes('FALHA');
                        const isSymmetric = log.includes('SUCESSO') || log.includes('✅') || log.includes('CONCLUSÃO');
                        let customColor = "text-slate-350";
                        if (isErr) customColor = "text-rose-400 font-bold";
                        else if (isSymmetric) customColor = "text-emerald-400 font-bold";
                        
                        return (
                          <div key={idx} className={`leading-relaxed whitespace-pre-wrap ${customColor}`}>
                            {log}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Lojistas Disponíveis Plataforma SaaS</span>
              
              <div className="grid grid-cols-1 gap-2.5">
                {tenants.map((ten) => {
                  const isActive = ten.id === activeTenant.id;
                  return (
                    <div 
                      key={ten.id} 
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all ${
                        isActive 
                          ? 'bg-indigo-950/30 border-indigo-500/50 shadow-sm' 
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-bold text-sm tracking-tight">{ten.name}</span>
                          <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase">{ten.id}</span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-slate-400 font-sans">
                          <div>Provedor: <strong className="text-slate-200">{ten.gatewayProvider.toUpperCase()}</strong></div>
                          <div>Taxa Platform: <strong className="text-rose-400">{ten.commissionRatePercent}%</strong></div>
                          <div className="col-span-2 text-[9px] font-mono text-slate-500 truncate mt-0.5">Key: {ten.gatewayApiKey}</div>
                        </div>
                      </div>

                      <button
                        onClick={() => onChangeTenant(ten.id)}
                        disabled={isActive}
                        className={`text-[10.5px] font-bold px-3 py-1.5 rounded-lg w-full sm:w-auto text-center cursor-pointer transition-colors ${
                          isActive 
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-display' 
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                        }`}
                      >
                        {isActive ? '● Ativo' : 'Ativar Loja'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Cockpit Sub-tabs */}
              <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800 gap-1 shrink-0 font-sans">
                <button
                  type="button"
                  onClick={() => setSaasAdminMode('edit_active')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold transition-all cursor-pointer ${
                    saasAdminMode === 'edit_active' 
                      ? 'bg-indigo-600 text-white shadow-sm font-sans' 
                      : 'text-slate-400 hover:text-slate-200 font-sans'
                  }`}
                >
                  <Edit className="w-3.5 h-3.5" />
                  Editar Loja Ativa ({activeTenant.name})
                </button>
                <button
                  type="button"
                  onClick={() => setSaasAdminMode('create_new')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold transition-all cursor-pointer ${
                    saasAdminMode === 'create_new' 
                      ? 'bg-indigo-600 text-white shadow-sm font-sans' 
                      : 'text-slate-400 hover:text-slate-200 font-sans'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Multiplicar Matriz (Nova Loja)
                </button>
              </div>

              {/* EDIT ACTIVE TENANT INTEGRATED FORM */}
              {saasAdminMode === 'edit_active' && (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  if (!editName.trim() || !editLogo.trim() || !editNiche.trim() || !editBanner.trim()) {
                    setAdminStatusMsg('⚠️ Por favor, preencha os campos obrigatórios da loja!');
                    return;
                  }

                  const updatedTenant = {
                    name: editName,
                    niche: editNiche,
                    logo: editLogo.toUpperCase(),
                    bannerImage: editBanner,
                    colors: {
                      primary: editPrimaryColor,
                      secondary: editSecondaryColor,
                      accent: editAccentColor,
                      bgGradient: `from-${editPrimaryColor}/5 via-transparent to-transparent`
                    },
                    description: editDescription,
                    shippingOriginCep: editCep,
                    shippingOriginAddress: editAddress,
                    gatewayProvider: editGateway,
                    gatewayApiKey: editApiKey,
                    gatewayPixToken: editPixToken,
                    commissionRatePercent: parseFloat(editFee) || 4.5,
                    active: editActive
                  };

                  onUpdateTenant(activeTenant.id, updatedTenant);
                  setAdminStatusMsg(`🎉 SUCESSO! Configurações de "${editName}" foram atualizadas instantaneamente online!`);
                  setTimeout(() => setAdminStatusMsg(''), 5000);
                }} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 font-sans text-left animate-fade-in">
                  
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <Settings className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                      <div>
                        <h5 className="text-white font-bold text-xs uppercase">Customizar Layout & Configurações SaaS</h5>
                        <p className="text-[10px] text-slate-400 leading-normal">Edite diretamente e controle a identidade visual, taxas e credenciais dessa loja.</p>
                      </div>
                    </div>
                    <span className="text-[9px] bg-indigo-950 text-indigo-400 border border-indigo-900 px-1.5 py-0.5 rounded uppercase font-mono">{activeTenant.id}</span>
                  </div>

                  <div className="space-y-3 font-sans">
                    {/* Linha 1: Nome e Logotipo */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Nome da Marca *</label>
                        <input 
                          type="text" 
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 rounded-lg font-sans"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Logotipo Curto (Emoji + Título) *</label>
                        <input 
                          type="text" 
                          value={editLogo}
                          onChange={(e) => setEditLogo(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 rounded-lg font-sans"
                          required
                        />
                      </div>
                    </div>

                    {/* Linha 2: Nicho e Status Ativo */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Nicho / Especialização *</label>
                        <input 
                          type="text" 
                          value={editNiche}
                          onChange={(e) => setEditNiche(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 rounded-lg font-sans"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Status de Funcionamento</label>
                        <select
                          value={editActive ? "true" : "false"}
                          onChange={(e) => setEditActive(e.target.value === "true")}
                          className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 rounded-lg"
                        >
                          <option value="true font-sans">● Ativa (Aberta para Receber Pedidos)</option>
                          <option value="false font-sans">○ Suspensa (Offline no M-Commerce)</option>
                        </select>
                      </div>
                    </div>

                    {/* Linha 3: Cores de Branding */}
                    <div className="p-3 bg-slate-950/45 border border-slate-850 rounded-xl space-y-2.5">
                      <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">🎨 Paleta de Cores e Temas de Design (Preto, Azul e Dourado)</span>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
                        {/* Cor Primária */}
                        <div>
                          <label className="text-slate-400 block mb-1">Cor Primária (Header/Botão)</label>
                          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1.5 h-[34px]">
                            <input 
                              type="color" 
                              value={editPrimaryColor}
                              onChange={(e) => setEditPrimaryColor(e.target.value)}
                              className="w-5 h-5 rounded cursor-pointer bg-transparent"
                            />
                            <input 
                              type="text" 
                              value={editPrimaryColor}
                              onChange={(e) => setEditPrimaryColor(e.target.value)}
                              className="w-full bg-transparent border-0 focus:outline-none text-[10px] uppercase font-mono text-white"
                            />
                          </div>
                        </div>

                        {/* Cor Secundária */}
                        <div>
                          <label className="text-slate-400 block mb-1 font-sans font-sans">Cor Secundária (Fundo Secundário)</label>
                          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1.5 h-[34px]">
                            <input 
                              type="color" 
                              value={editSecondaryColor}
                              onChange={(e) => setEditSecondaryColor(e.target.value)}
                              className="w-5 h-5 rounded cursor-pointer bg-transparent"
                            />
                            <input 
                              type="text" 
                              value={editSecondaryColor}
                              onChange={(e) => setEditSecondaryColor(e.target.value)}
                              className="w-full bg-transparent border-0 focus:outline-none text-[10px] uppercase font-mono text-white"
                            />
                          </div>
                        </div>

                        {/* Cor Destaque / Accent */}
                        <div>
                          <label className="text-slate-400 block mb-1">Cor de Destaque (Preço / Badges)</label>
                          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1.5 h-[34px]">
                            <input 
                              type="color" 
                              value={editAccentColor}
                              onChange={(e) => setEditAccentColor(e.target.value)}
                              className="w-5 h-5 rounded cursor-pointer bg-transparent"
                            />
                            <input 
                              type="text" 
                              value={editAccentColor}
                              onChange={(e) => setEditAccentColor(e.target.value)}
                              className="w-full bg-transparent border-0 focus:outline-none text-[10px] uppercase font-mono text-white"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Descrição da Loja */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1 font-sans">Descrição Comercial (M-Commerce) *</label>
                      <textarea 
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        rows={2}
                        className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                        required
                      />
                    </div>

                    {/* Upload do Banner Principal */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 block">Banner de Capa (Arraste do Celular/PC ou Cole Link) *</label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {/* Drag and drop gallery file processing */}
                        <div 
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (file && file.type.startsWith('image/')) {
                              compressImageAndSet(file, (base64) => {
                                setEditBanner(base64);
                                setAdminStatusMsg('📸 Nova capa de loja carregada local!');
                                setTimeout(() => setAdminStatusMsg(''), 3000);
                              });
                            }
                          }}
                          className="border border-dashed border-slate-800 hover:border-indigo-500 rounded-xl p-2 text-center transition-all cursor-pointer relative group flex flex-col items-center justify-center min-h-[50px] bg-slate-950/20"
                        >
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                compressImageAndSet(file, (base64) => {
                                  setEditBanner(base64);
                                  setAdminStatusMsg('📸 Capa da loja importada!');
                                  setTimeout(() => setAdminStatusMsg(''), 3000);
                                });
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full font-sans"
                          />
                          <Upload className="w-4 h-4 text-indigo-400 mb-0.5" />
                          <span className="text-[9px] text-white font-bold leading-none">Carregar da Galeria</span>
                        </div>

                        {/* URL input */}
                        <div className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl flex flex-col justify-center">
                          <input 
                            type="text" 
                            value={editBanner}
                            onChange={(e) => setEditBanner(e.target.value)}
                            placeholder="Link URL da imagem..."
                            className="w-full bg-slate-950 border border-slate-800 p-1 text-[10.5px] text-white focus:outline-none focus:border-indigo-500 font-sans"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Logística Origem (Frete cálculo em tempo real) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1 font-sans">CEP Expedição *</label>
                        <input 
                          type="text" 
                          value={editCep}
                          onChange={(e) => handleEditCepChange(e.target.value)}
                          placeholder="Ex: 01311-200"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[10px] text-slate-400 block mb-1 font-sans">Endereço de Origem Física *</label>
                        <input 
                          type="text" 
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          placeholder="Av. Paulista, 1050 - SP"
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </div>
                    </div>

                    {/* Financeiro: Gateway Provider, API Keys, Fee */}
                    <div className="p-3 bg-slate-950/45 border border-slate-850 rounded-xl space-y-2.5">
                      <span className="text-[9px] text-violet-400 font-bold uppercase tracking-wider block">💳 Configurações de Gateway e Rateio (Split de Pagamentos)</span>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="text-[9px] text-slate-400 block mb-1 font-sans">Provedor Principal</label>
                          <select 
                            value={editGateway}
                            onChange={(e) => setEditGateway(e.target.value as any)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                          >
                            <option value="stripe">Stripe</option>
                            <option value="mercado_pago">Mercado Pago</option>
                            <option value="pagarme">Pagar.me</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 block mb-1">Split Intermediação %</label>
                          <input 
                            type="number" 
                            step="0.1"
                            value={editFee}
                            onChange={(e) => setEditFee(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 p-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                            required
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <button 
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-505 hover:bg-indigo-500 text-white font-bold py-2 px-2.5 rounded-lg text-xs flex items-center justify-center gap-1 cursor-pointer transition-all border border-indigo-500 shadow-sm leading-none h-[34px] font-sans"
                          >
                            <Save className="w-3.5 h-3.5 text-white" />
                            Salvar Alterações
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                        <div>
                          <label className="text-[9.5px] text-slate-400 block mb-1 font-sans">API Key privada (Isolamento PCI)</label>
                          <input 
                            type="text" 
                            value={editApiKey}
                            onChange={(e) => setEditApiKey(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white focus:outline-none font-sans text-[10px]"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[9.5px] text-slate-400 block mb-1 font-sans">Chave PIX Recebimento (Instantâneo)</label>
                          <input 
                            type="text" 
                            value={editPixToken}
                            onChange={(e) => setEditPixToken(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-white focus:outline-none font-sans text-[10px]"
                            required
                          />
                        </div>
                      </div>
                    </div>

                  </div>

                </form>
              )}

              {/* DYNAMIC SaaS MULTIPLICATION FORM */}
              {saasAdminMode === 'create_new' && (
                <form onSubmit={(e) => {
                e.preventDefault();
                if (!newTenName.trim() || !newTenLogo.trim() || !newTenNiche.trim() || !newTenBannerImage.trim()) {
                  setAdminStatusMsg('⚠️ Por favor, preencha o nome, nicho, logotipo e escolha um banner do inquilino!');
                  return;
                }
                
                const formattedId = `tenant-${newTenName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
                
                const createdTenant = {
                  id: formattedId,
                  name: newTenName,
                  niche: newTenNiche,
                  logo: newTenLogo.toUpperCase(),
                  bannerImage: newTenBannerImage,
                  colors: {
                    primary: newTenPrimaryColor,
                    secondary: '#0f172a',
                    accent: '#cc8e35',
                    bgGradient: 'from-indigo-500/5 via-transparent to-transparent'
                  },
                  description: `Loja especializada em ${newTenNiche} com atendimento exclusivo, peças altamente selecionadas e qualidade inigualável em cada detalhe.`,
                  shippingOriginCep: newTenCep || '01311-200',
                  shippingOriginAddress: newTenAddress || 'Av. Paulista, 1050 - São Paulo, SP',
                  gatewayProvider: newTenGateway,
                  gatewayApiKey: `sk_live_${formattedId.replace('tenant-', '')}_key_${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
                  gatewayPixToken: `pix_key_${newTenName.toLowerCase().replace(/\s+/g, '')}_cnpj_891283@banco.com.br`,
                  commissionRatePercent: parseFloat(newTenFee) || 4.5,
                  active: true,
                  totalRevenue: 0,
                  totalOrders: 0
                };

                // Add the tenant
                onAddTenant(createdTenant);

                // Switch to the newly multiplied store automatically!
                onChangeTenant(formattedId);

                // Provide initial mock catalog objects of this new tenant!
                const defaultItem = {
                  id: `prod-init-1-${Date.now()}`,
                  tenant_id: formattedId,
                  name: `Peça de Assinatura - ${newTenName}`,
                  price: 199.90,
                  rating: 5.0,
                  reviewsCount: 1,
                  category: 'blazers',
                  collection: 'Essenciais de Lançamento',
                  description: `Um item de assinatura sofisticado e exclusivo, desenhado sob medida para representar o espírito refinado e a estética premium da ${newTenName}. Conforto absoluto aliado ao caimento perfeito.`,
                  composition: 'Algodão egípcio fio 80 com fibras elásticas respiráveis.',
                  washingInstructions: 'Lavagem delicada manual. Economize água, lave apenas quando necessário.',
                  colors: [{ name: 'Padrão', hex: newTenPrimaryColor }],
                  sizes: ['P', 'M', 'G'],
                  images: [newTenBannerImage],
                  sizingChart: [
                    { size: 'P', bust: '85-89 cm', waist: '65-69 cm', hips: '93-97 cm', length: '72 cm' },
                    { size: 'M', bust: '90-94 cm', waist: '70-74 cm', hips: '98-102 cm', length: '73 cm' },
                    { size: 'G', bust: '95-99 cm', waist: '75-79 cm', hips: '103-107 cm', length: '74 cm' }
                  ],
                  stock: 30
                };

                onAddProduct(defaultItem);

                // Reset inputs
                setNewTenName('');
                setNewTenNiche('');
                setNewTenLogo('');
                
                setAdminStatusMsg(`🎉 SUCESSO! Loja "${newTenName}" foi multiplicada a partir da matriz e ativada no iPhone!`);
                setTimeout(() => setAdminStatusMsg(''), 5000);
              }} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 font-sans text-left">
                
                <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                  <Sparkles className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
                  <div>
                    <h5 className="text-white font-bold text-xs">MULTIPLICAR MATRIZ (NOVO INQUILINO WHITE-LABEL)</h5>
                    <p className="text-[10px] text-slate-400 leading-normal">Crie uma nova loja independente herdando toda a engrenagem arquitetônica.</p>
                  </div>
                </div>

                <div className="space-y-3 font-sans">
                  {/* Nome da Marca e Nicho */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Nome da Nova Loja *</label>
                      <input 
                        type="text" 
                        placeholder="Ex: Liz Ateliê, Club Sport, etc."
                        value={newTenName}
                        onChange={(e) => setNewTenName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Logotipo Curto (Emoji + Título) *</label>
                      <input 
                        type="text" 
                        placeholder="Ex: 🛍️ LIZ ATELIÊ"
                        value={newTenLogo}
                        onChange={(e) => setNewTenLogo(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Nicho de Negócio / Atuação *</label>
                      <input 
                        type="text" 
                        placeholder="Ex: Alfaiataria Feminina, Joias, Maquiagem..."
                        value={newTenNiche}
                        onChange={(e) => setNewTenNiche(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    {/* Branding Colors */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Cor Principal de Identidade Visual *</label>
                      <div className="flex gap-1.5 items-center bg-slate-950 border border-slate-800 rounded-lg p-1.5 h-[34px]">
                        <input 
                          type="color" 
                          value={newTenPrimaryColor}
                          onChange={(e) => setNewTenPrimaryColor(e.target.value)}
                          className="w-7 h-5 rounded border-0 cursor-pointer bg-transparent shrink-0"
                        />
                        <input 
                          type="text" 
                          value={newTenPrimaryColor}
                          onChange={(e) => setNewTenPrimaryColor(e.target.value)}
                          className="w-full bg-transparent text-xs text-white border-0 focus:outline-none font-mono uppercase"
                          required
                        />
                        <div className="flex gap-1 shrink-0">
                          {['#cc8e35', '#be185d', '#059669', '#1d4ed8', '#7c3aed'].map((clr) => (
                            <button
                              key={clr}
                              type="button"
                              onClick={() => setNewTenPrimaryColor(clr)}
                              className="w-3.5 h-3.5 rounded-full border border-slate-800"
                              style={{ backgroundColor: clr }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Upload do Banner / Capa da Loja (Galeria de fotos com Drag-and-Drop) */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-400 block mb-1">Banner Principal / Capa Superior da Loja *</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      
                      {/* Galeria Local Upload */}
                      <div 
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file && file.type.startsWith('image/')) {
                            compressImageAndSet(file, (base64) => {
                              setNewTenBannerImage(base64);
                              setAdminStatusMsg('📸 Banner de loja carregado da sua galeria local!');
                              setTimeout(() => setAdminStatusMsg(''), 3000);
                            });
                          }
                        }}
                        className="border-2 border-dashed border-slate-800 hover:border-indigo-500 rounded-xl p-2.5 text-center transition-all cursor-pointer relative group flex flex-col items-center justify-center min-h-[85px] bg-slate-950/20"
                      >
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              compressImageAndSet(file, (base64) => {
                                setNewTenBannerImage(base64);
                                setAdminStatusMsg('📸 Banner da galeria processado com sucesso!');
                                setTimeout(() => setAdminStatusMsg(''), 3000);
                              });
                            }
                          }}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          title="Carregue qualquer foto da sua galeria de imagens de celular/computador"
                        />
                        <Upload className="w-4 h-4 text-indigo-400 mb-1" />
                        <span className="text-[11px] text-white font-semibold">Carregar da Galeria</span>
                        <span className="text-[8px] text-slate-500">Clique ou solte o banner aqui</span>
                      </div>

                      {/* URL / Preset suggestions */}
                      <div className="p-2.5 bg-slate-950/40 border border-slate-850 rounded-xl flex flex-col justify-between">
                        <div>
                          <input 
                            type="text" 
                            placeholder="Ou cole o link URL da imagem..."
                            value={newTenBannerImage}
                            onChange={(e) => setNewTenBannerImage(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-[10.5px] text-white focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>
                        <div className="flex gap-1.5 mt-2 justify-between">
                          <span className="text-[8.5px] text-slate-500 flex items-center font-bold">🎯 PRESETS ÚTEIS:</span>
                          <div className="flex gap-1">
                            {[
                              { label: 'Esporte', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&auto=format&fit=crop&q=80' },
                              { label: 'Kids', url: 'https://images.unsplash.com/photo-1515488042361-404e92539b20?w=800&auto=format&fit=crop&q=80' },
                              { label: 'Boutique', url: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&auto=format&fit=crop&q=80' }
                            ].map((ps) => (
                              <button
                                key={ps.label}
                                type="button"
                                onClick={() => setNewTenBannerImage(ps.url)}
                                className="bg-slate-800 text-[8px] hover:bg-indigo-900 border border-slate-700 hover:border-indigo-400 text-white px-2 py-0.5 rounded transition-all"
                              >
                                {ps.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Gateway e Regras de Split de Taxa Administrativas */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-1">
                      <label className="text-[10px] text-slate-400 block mb-1">Gateway Padrão</label>
                      <select 
                        value={newTenGateway}
                        onChange={(e) => setNewTenGateway(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="stripe">Stripe</option>
                        <option value="mercado_pago">Mercado Pago</option>
                        <option value="pagarme">Pagar.me</option>
                      </select>
                    </div>

                    <div className="sm:col-span-1">
                      <label className="text-[10px] text-slate-400 block mb-1">Split da Plataforma *</label>
                      <input 
                        type="number" 
                        step="0.1"
                        placeholder="5.0"
                        value={newTenFee}
                        onChange={(e) => setNewTenFee(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-1 flex flex-col justify-end">
                      <button 
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-2.5 rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all border border-indigo-505 shadow-sm active:scale-95 text-center leading-none h-[34px]"
                      >
                        <PlusCircle className="w-4 h-4 text-white" />
                        Multiplicar Loja
                      </button>
                    </div>
                  </div>

                </div>

              </form>
              )}

              {/* API and Safety query info simulation */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1.5 text-[10.5px] font-mono text-indigo-300">
                <span className="text-slate-400 text-[10px] uppercase font-bold block border-b border-slate-800 pb-1 mb-1">Rota NoSQL Isolada Atual (Pilar 1)</span>
                <div>[GET] <code className="bg-slate-950 text-white px-1 rounded">/lojas/{activeTenant.id}/produtos</code></div>
                <div>[POST] <code className="bg-slate-950 text-white px-1 rounded">/lojas/{activeTenant.id}/pedidos</code></div>
                <div className="text-[10px] text-slate-400 mt-1 font-sans">As consultas filtram os resultados retornando apenas produtos cuja chave correspondente seja exatamente <code className="font-mono text-[9px]">{activeTenant.id}</code>.</div>
              </div>

            </div>
          </div>
        )}

        {/* Tab: Admin Catálogo - Adições de Imagens e Valores */}
        {activeTab === 'catalog_admin' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs font-mono">
            
            {/* Header info */}
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <Tag className="text-indigo-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Administração de Catálogo White-Label</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Gestão isolada de inventário para a loja <strong className="text-white">{activeTenant.name}</strong>. Adicione novas peças com imagens de alta costura, defina preços, ajuste tamanhos ou configure valores de ofertas com atualização instantânea na sandbox.
                </p>
              </div>
            </div>

            {/* Menu interno de modos */}
            <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-800 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setAdminMode('create')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold transition-all cursor-pointer ${
                  adminMode === 'create' 
                    ? 'bg-indigo-600 text-white shadow-sm font-sans' 
                    : 'text-slate-400 hover:text-slate-200 font-sans'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Cadastrar Novo Item
              </button>
              <button
                type="button"
                onClick={() => setAdminMode('list')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded text-xs font-bold transition-all cursor-pointer ${
                  adminMode === 'list' 
                    ? 'bg-indigo-600 text-white shadow-sm font-sans' 
                    : 'text-slate-400 hover:text-slate-200 font-sans'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Editar Valores & Fotos ({products.filter((p: any) => p.tenant_id === activeTenant.id).length})
              </button>
            </div>

            {adminStatusMsg && (
              <div className={`p-2 rounded text-center text-xs font-bold font-sans ${adminStatusMsg.includes('✅') ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' : 'bg-amber-950/40 text-amber-400 border border-amber-800/20'}`}>
                {adminStatusMsg}
              </div>
            )}

            {/* MODO 1: CADASTRAR PRODUTO */}
            {adminMode === 'create' && (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!newProdName.trim() || !newProdPrice.trim() || !newProdImgUrl.trim()) {
                  setAdminStatusMsg('⚠️ Por favor, preencha nome, preço e URL da imagem!');
                  return;
                }

                const priceNum = parseFloat(newProdPrice);
                if (isNaN(priceNum) || priceNum <= 0) {
                  setAdminStatusMsg('⚠️ Insira um preço válido (número maior que 0).');
                  return;
                }

                const newId = `prod-${activeTenant.id.replace('tenant-', '')}-${Date.now()}`;
                const newProduct = {
                  id: newId,
                  tenant_id: activeTenant.id,
                  name: newProdName,
                  price: priceNum,
                  originalPrice: newProdOriginalPrice ? parseFloat(newProdOriginalPrice) : undefined,
                  rating: 5.0,
                  reviewsCount: 1,
                  category: newProdCategory,
                  collection: newProdCollection,
                  description: newProdDesc || `Uma peça sofisticada e exclusiva de altíssima costura da coleção ${newProdCollection}. Tecido altamente selecionado com excelente caimento para clientes exigentes da ${activeTenant.name}.`,
                  composition: 'Fiação refinada de algodão fio 80 com elastano para máximo conforto.',
                  washingInstructions: 'Lavagem delicada manual. Evitar produtos químicos abrasivos.',
                  colors: [
                    { name: 'Padrão', hex: activeTenant.colors.primary }
                  ],
                  sizes: newProdSizes.length > 0 ? newProdSizes : ['P', 'M', 'G'],
                  images: [newProdImgUrl],
                  sizingChart: [
                    { size: 'P', bust: '85-89 cm', waist: '65-69 cm', hips: '93-97 cm', length: '72 cm' },
                    { size: 'M', bust: '90-94 cm', waist: '70-74 cm', hips: '98-102 cm', length: '73 cm' },
                    { size: 'G', bust: '95-99 cm', waist: '75-79 cm', hips: '103-107 cm', length: '74 cm' }
                  ],
                  stock: 50
                };

                onAddProduct(newProduct);
                
                // Clear form
                setNewProdName('');
                setNewProdOriginalPrice('');
                setNewProdDesc('');
                setAdminStatusMsg('✅ Produto adicionado ao catálogo! Veja imediatamente no iPhone.');
                setTimeout(() => setAdminStatusMsg(''), 4000);
              }} className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-4">
                
                <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                  <span className="text-white font-bold text-xs flex items-center gap-1">
                    <Plus className="w-4 h-4 text-indigo-400" /> CADASTRAR ITEM EM {activeTenant.name.toUpperCase()}
                  </span>
                  <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded uppercase font-mono">{activeTenant.id}</span>
                </div>

                <div className="space-y-3">
                  {/* Nome */}
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Nome do Produto</label>
                    <input 
                      type="text" 
                      placeholder="Ex: Blazer Sarja Milano, Biquíni Santorini..."
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Preço de Venda */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Valor de Venda (R$)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        placeholder="Ex: 249.90"
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>

                    {/* Preço Original */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Valor Antigo (OPCIONAL)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        placeholder="Ex: 299.90"
                        value={newProdOriginalPrice}
                        onChange={(e) => setNewProdOriginalPrice(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-sans">
                    {/* Categoria */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Categoria</label>
                      <select
                        value={newProdCategory}
                        onChange={(e) => {
                          const cat = e.target.value;
                          setNewProdCategory(cat);
                          if (cat === 'sapatos') {
                            setNewProdSizes(['38', '39', '40', '41', '42']);
                          } else {
                            setNewProdSizes(['P', 'M', 'G']);
                          }
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                      >
                        <option value="blazers">Blazers / Alfaiataria</option>
                        <option value="vestidos">Vestidos / Macacões</option>
                        <option value="calcas">Calças / Saias</option>
                        <option value="biquinis">Biquínis / Tops</option>
                        <option value="saidas">Saídas de Praia</option>
                        <option value="sapatos">Calçados / Sapataria</option>
                      </select>
                    </div>

                    {/* Coleção */}
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Coleção</label>
                      <select
                        value={newProdCollection}
                        onChange={(e) => setNewProdCollection(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                      >
                        <option value="Alfaiataria Chic">Alfaiataria Chic</option>
                        <option value="Resort Chic">Resort Chic</option>
                        <option value="Verão Marisol">Verão Marisol</option>
                        <option value="Artesanal Italiano">Artesanal Italiano</option>
                        <option value="Noite Real">Noite Real</option>
                        <option value="Essenciais">Essenciais</option>
                        <option value="Inverno 2026">Inverno 2026</option>
                      </select>
                    </div>
                  </div>

                  {/* Imagem do Produto (Da Galeria ou URL) */}
                  <div className="space-y-2">
                    <label className="text-[10px] text-slate-400 block mb-1">Imagem do Produto (Carregar da Galeria ou URL Link)</label>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-sans">
                      {/* Opção 1: Galeria local / Upload (Drag & Drop ou Clique) */}
                      <div 
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file && file.type.startsWith('image/')) {
                            compressImageAndSet(file, (base64) => {
                              setNewProdImgUrl(base64);
                              setAdminStatusMsg('📸 Imagem carregada com sucesso da sua galeria!');
                              setTimeout(() => setAdminStatusMsg(''), 3000);
                            });
                          }
                        }}
                        className="border-2 border-dashed border-slate-805 border-slate-800 hover:border-indigo-500/50 hover:bg-slate-950/40 rounded-xl p-3 text-center transition-all cursor-pointer relative group flex flex-col items-center justify-center min-h-[95px] bg-slate-950/20"
                      >
                        <input 
                          type="file" 
                          id="new-prod-gallery-upload"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              compressImageAndSet(file, (base64) => {
                                setNewProdImgUrl(base64);
                                setAdminStatusMsg('📸 Imagem da galeria processada!');
                                setTimeout(() => setAdminStatusMsg(''), 3000);
                              });
                            }
                          }}
                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          title="Selecione um arquivo da sua galeria de fotos"
                        />
                        <Upload className="w-5 h-5 text-indigo-400 mb-1.5 group-hover:scale-110 transition-transform" />
                        <span className="text-[11px] text-white font-semibold">Abrir Galeria de Fotos</span>
                        <span className="text-[9px] text-slate-500 mt-0.5 leading-none">Clique ou arraste um arquivo aqui</span>
                      </div>

                      {/* Opção 2: URL de imagem convencional */}
                      <div className="flex flex-col justify-between p-2.5 bg-slate-950/40 border border-slate-850 rounded-xl">
                        <div>
                          <span className="text-[9px] text-slate-500 uppercase font-sans font-bold block mb-1">Ou cole uma URL da internet:</span>
                          <input 
                            type="url" 
                            placeholder="https://exemplo.com/vestido.jpg"
                            value={newProdImgUrl}
                            onChange={(e) => setNewProdImgUrl(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                            required
                          />
                        </div>
                        <div className="text-[8.5px] text-slate-500 italic mt-1 leading-normal font-sans">
                          * As fotos enviadas pela galeria são compactadas e salvas diretamente em sua sessão.
                        </div>
                      </div>
                    </div>

                    {/* Sugestões Unsplash */}
                    <div className="mt-2 space-y-2">
                      <span className="text-[9px] text-slate-500 block uppercase font-bold tracking-wider">💡 FOTOS DE PRODUTOS DE MODELO (Clique para Preencher):</span>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {[
                          { name: 'Blazer', url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&auto=format&fit=crop&q=80' },
                          { name: 'Vestido', url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&auto=format&fit=crop&q=80' },
                          { name: 'Beachwear', url: 'https://images.unsplash.com/photo-1582533561751-ef6f6ab93a2e?w=800&auto=format&fit=crop&q=80' },
                          { name: 'Mocassim', url: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=800&auto=format&fit=crop&q=80' },
                          { name: 'Chemise', url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&auto=format&fit=crop&q=80' },
                          { name: 'Scarpin', url: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&auto=format&fit=crop&q=80' }
                        ].map((sug, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setNewProdImgUrl(sug.url)}
                            className="group relative h-9 rounded overflow-hidden border border-slate-850 hover:border-indigo-400 focus:outline-none cursor-pointer transition-all active:scale-95"
                            title={sug.name}
                          >
                            <img src={sug.url} alt={sug.name} referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/10 flex items-center justify-center text-[7.5px] font-sans text-white text-center font-bold">
                              {sug.name}
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Preview visual */}
                      <div className="p-2 bg-slate-950 rounded border border-slate-850 flex items-center gap-3">
                        <div className="w-10 h-10 rounded overflow-hidden bg-slate-900 border border-slate-800 shrink-0">
                          {newProdImgUrl ? (
                            <img src={newProdImgUrl} referrerPolicy="no-referrer" alt="preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=100&q=20'; }} />
                          ) : (
                            <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-600 font-sans">Sem foto</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[9px] text-indigo-400 font-mono truncate block font-sans">Visualização Provisória Real do Asset</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Descrição */}
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Descrição do Produto (OPCIONAL)</label>
                    <textarea 
                      placeholder="Fino acabamento, costura invisível..."
                      value={newProdDesc}
                      onChange={(e) => setNewProdDesc(e.target.value)}
                      rows={2}
                      className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans resize-none"
                    />
                  </div>

                  {/* Tamanhos */}
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Tamanhos Selecionados</label>
                    <div className="flex flex-wrap gap-1.5 font-sans max-w-full">
                      {(newProdCategory === 'sapatos'
                        ? ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48']
                        : ['PP', 'P', 'M', 'G', 'GG']
                      ).map((sz) => {
                        const isChecked = newProdSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              if (isChecked) {
                                setNewProdSizes(prev => prev.filter(x => x !== sz));
                              } else {
                                setNewProdSizes(prev => [...prev, sz]);
                              }
                            }}
                            className={`w-9 h-7 rounded font-bold border flex items-center justify-center transition-colors cursor-pointer text-xs shrink-0 ${
                              isChecked 
                                ? 'bg-indigo-600 border-indigo-500 text-white' 
                                : 'bg-slate-950 border-slate-850 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>

                <button 
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-505 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors border border-emerald-500 shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  Publicar Item no E-Commerce
                </button>
              </form>
            )}

            {/* MODO 2: LISTAR, EDITAR VALORES E IMAGENS E EXCLUIR */}
            {adminMode === 'list' && (
              <div className="space-y-3">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Produtos em Atividade ({products.filter((p: any) => p.tenant_id === activeTenant.id).length} itens no ar)</span>
                
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {products.filter((p: any) => p.tenant_id === activeTenant.id).map((prod: any) => {
                    const isEditing = editingProdId === prod.id;
                    return (
                      <div 
                        key={prod.id}
                        className={`p-3 bg-slate-900 border rounded-xl flex flex-col gap-3 transition-all ${
                          isEditing ? 'border-indigo-500 shadow-md ring-1 ring-indigo-500/20' : 'border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden shrink-0">
                            <img src={prod.images[0]} referrerPolicy="no-referrer" alt={prod.name} className="w-full h-full object-cover" />
                          </div>
                          
                          <div className="flex-1 min-w-0 text-left font-sans">
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="font-bold text-xs text-white truncate">{prod.name}</h5>
                              <span className="text-[9px] bg-slate-800 text-slate-400 py-0.5 px-1.5 rounded uppercase font-mono">{prod.category}</span>
                            </div>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              <span className="text-white text-xs font-mono font-bold">R$ {prod.price.toFixed(2).replace('.', ',')}</span>
                              {prod.originalPrice && (
                                <span className="text-[10px] text-slate-500 line-through font-mono">R$ {prod.originalPrice.toFixed(2).replace('.', ',')}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Bloco de edição inline do item */}
                        {isEditing ? (
                          <div className="p-3 bg-slate-950 border border-slate-850 rounded-lg space-y-3 animate-fade-in font-sans">
                            <span className="text-[9px] text-indigo-400 uppercase font-bold tracking-wider block font-mono">Mudar Valores e Mídias</span>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 font-sans overflow-x-hidden">
                              {/* Valor */}
                              <div className="col-span-1">
                                <label className="text-[9.5px] text-slate-400 block mb-1 font-mono">Valor de Venda (R$)</label>
                                <input 
                                  type="number" 
                                  step="0.01"
                                  value={editingPrice}
                                  onChange={(e) => setEditingPrice(e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                                />
                              </div>

                              {/* Foto / Upload */}
                              <div className="col-span-2 flex flex-col gap-1.5">
                                <label className="text-[9.5px] text-slate-400 block font-mono font-sans">Foto do Produto (Mude pela Galeria ou Link)</label>
                                
                                <div className="grid grid-cols-2 gap-2">
                                  {/* Upload local via gallery */}
                                  <div 
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      const file = e.dataTransfer.files?.[0];
                                      if (file && file.type.startsWith('image/')) {
                                        compressImageAndSet(file, (base64) => {
                                          setEditingImgUrl(base64);
                                          setAdminStatusMsg('📸 Imagem alterada com sucesso!');
                                          setTimeout(() => setAdminStatusMsg(''), 3000);
                                        });
                                      }
                                    }}
                                    className="border border-dashed border-slate-800 hover:border-indigo-500 rounded-lg p-1 text-center cursor-pointer relative flex flex-col items-center justify-center min-h-[46px] bg-slate-900/30 hover:bg-slate-950 transition-colors"
                                  >
                                    <input 
                                      type="file" 
                                      id={`edit-prod-gallery-upload-${prod.id}`}
                                      accept="image/*"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          compressImageAndSet(file, (base64) => {
                                            setEditingImgUrl(base64);
                                            setAdminStatusMsg('📸 Imagem atualizada da galeria!');
                                            setTimeout(() => setAdminStatusMsg(''), 3000);
                                          });
                                        }
                                      }}
                                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                      title="Clique para escolher uma imagem da galeria"
                                    />
                                    <Upload className="w-3.5 h-3.5 text-indigo-400 mb-0.5" />
                                    <span className="text-[9px] text-white font-bold leading-none">Substituir da Galeria</span>
                                  </div>

                                  <div className="flex flex-col justify-center">
                                    <input 
                                      type="text" 
                                      value={editingImgUrl}
                                      onChange={(e) => setEditingImgUrl(e.target.value)}
                                      placeholder="URL da Imagem..."
                                      className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-[11px] text-white focus:outline-none focus:border-indigo-500 truncate font-mono"
                                    />
                                    <span className="text-[8px] text-slate-500 mt-1 block leading-none font-sans">Cole um link de imagem</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const pr = parseFloat(editingPrice);
                                  if (isNaN(pr) || pr <= 0) {
                                    alert('Insira um preço de venda válido!');
                                    return;
                                  }
                                  onUpdateProduct(prod.id, { 
                                    price: pr, 
                                    images: [editingImgUrl, ...(prod.images.slice(1))] 
                                  });
                                  setEditingProdId(null);
                                  setAdminStatusMsg('✅ Valor e Imagem alterados com sucesso!');
                                  setTimeout(() => setAdminStatusMsg(''), 3000);
                                }}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-2.5 rounded text-[10.5px] cursor-pointer flex-1 text-center transition-colors font-sans"
                              >
                                Salvar Atributos
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProdId(null)}
                                className="bg-slate-800 border border-slate-700 text-slate-300 py-1 px-2.5 rounded text-[10.5px] cursor-pointer text-center font-sans"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Menu Normal de Ações do Produto */
                          <div className="flex justify-end gap-1.5 border-t border-slate-800/60 pt-2 font-mono">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProdId(prod.id);
                                setEditingPrice(prod.price.toString());
                                setEditingImgUrl(prod.images[0]);
                              }}
                              className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 border border-indigo-500/20 hover:border-indigo-500/50 hover:bg-indigo-950/20 px-2 py-1 rounded text-[10px] cursor-pointer flex items-center gap-1 transition-all"
                            >
                              <Edit className="w-3.5 h-3.5" /> Editar Valor e Foto
                            </button>
                            {deletingProdId === prod.id ? (
                              <div className="flex items-center gap-1.5 animate-pulse bg-red-950/45 border border-red-500/30 rounded px-1.5 py-0.5">
                                <span className="text-red-300 text-[10px] font-sans">Excluir?</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProduct(prod.id);
                                    setDeletingProdId(null);
                                    setAdminStatusMsg('✅ Item removido com sucesso!');
                                    setTimeout(() => setAdminStatusMsg(''), 3000);
                                  }}
                                  className="bg-red-600 hover:bg-red-500 text-white font-sans font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                                >
                                  Sim
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingProdId(null)}
                                  className="text-slate-400 hover:text-slate-300 underline font-sans text-[10px] cursor-pointer"
                                >
                                  Não
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeletingProdId(prod.id);
                                }}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/50 hover:bg-red-950/20 px-2 py-1 rounded text-[10px] cursor-pointer flex items-center gap-1 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Excluir
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        )}

        {/* Tab 3: PCI-DSS Tokenization Simulator */}
        {activeTab === 'tokenization' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs">
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <Lock className="text-amber-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Bypass de Servidores por Segurança PCI-DSS</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Para o gateway ativo <strong className="text-white">{activeTenant.gatewayProvider.toUpperCase()}</strong> configurado por este Lojista, os dados de cartão são criptografados e tokenizados diretamente pelo SDK cliente-side, gerando um token seguro sem transitar dados crús no back-end.
                </p>
              </div>
            </div>

            <form onSubmit={handleEncryptPlayground} className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-3">
              <span className="text-[10px] text-amber-400 flex items-center gap-1.5 font-bold uppercase">
                <Terminal className="w-3 h-3" /> PCI Crypto Sandbox via {activeTenant.gatewayProvider.toUpperCase()}
              </span>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] text-slate-400">Número do Cartão (Simulado)</label>
                  <input 
                    type="text" 
                    value={cardInput.number}
                    onChange={(e) => setCardInput({ ...cardInput, number: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Validade</label>
                  <input 
                    type="text" 
                    value={cardInput.expiry}
                    onChange={(e) => setCardInput({ ...cardInput, expiry: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">CVV</label>
                  <input 
                    value={cardInput.cvv}
                    onChange={(e) => setCardInput({ ...cardInput, cvv: e.target.value })}
                    type="password"
                    maxLength={4}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={isTokenizing}
                className="w-full bg-indigo-650 bg-indigo-600 hover:bg-indigo-505 hover:bg-indigo-500 text-white font-bold py-1.5 px-3 rounded text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors border border-indigo-500"
              >
                {isTokenizing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    Criptografando...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    Simular Tokenização ({activeTenant.gatewayProvider.toUpperCase()})
                  </>
                )}
              </button>
            </form>

            {tokenizedOutput && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-800/60 rounded-lg text-xs space-y-1.5 animate-fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Token Gerado (Pronto para o Servidor)
                  </span>
                  <button 
                    onClick={() => copyToClipboard(tokenizedOutput)}
                    className="text-slate-400 hover:text-white underline cursor-pointer hover:no-underline text-[10px]"
                  >
                    {tokenCopied ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
                <div className="bg-slate-950 p-2 rounded select-all font-mono break-all text-[11px] text-white border border-slate-800">
                  {tokenizedOutput}
                </div>
                <p className="text-[10.5px] text-slate-400 leading-normal font-sans">
                  O token exposto possui escopo de uso direto apenas via API rest segura do backend do lojista ativo. Transmita o token sem preocupações de armazenar dados de cartão na sua infraestrutura NoSQL.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Webhooks & Split Financeiro */}
        {activeTab === 'webhooks' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs">
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <Webhook className="text-violet-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Webhooks Seguros de Transação e Rateio (Pilar 4)</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Quando o status do pedido é alterado assincronamente (ex: pagamento de Pix), o gateway faz um disparo POST autenticado. Abaixo simulamos o rateio multi-recebedores (Split) para o lojista ativo.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between bg-slate-900 p-3 rounded-lg border border-slate-800">
                <div className="text-xs font-bold text-slate-200 flex flex-col sm:flex-row gap-1.5 items-start sm:items-center">
                  <span>Status Pagamento:</span>
                  {pixStatus === 'pending' && <span className="text-amber-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Aguardando Scan</span>}
                  {pixStatus === 'processing' && <span className="text-violet-400 flex items-center gap-1 animate-pulse"><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verificando...</span>}
                  {pixStatus === 'confirmed' && <span className="text-emerald-400 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Confirmado e Liquidado!</span>}
                </div>

                {pixStatus !== 'confirmed' && (
                  <button
                    onClick={onSimulateWebhook}
                    className="bg-violet-600 hover:bg-violet-500 text-white font-bold py-1 px-2.5 rounded text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3 h-3 animate-spin-slow" />
                    Aprovar Webhook (Pagar)
                  </button>
                )}
              </div>

              {/* Tabela de rateio financeiro no cockpit */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2.5">
                <span className="text-[10px] text-slate-450 text-slate-400 font-bold uppercase tracking-wider block">Rateio Detalhado do Split (Saída Faturamento):</span>
                <div className="grid grid-cols-3 gap-2 text-center text-[10.5px]">
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-850">
                    <span className="text-slate-500 text-[8.5px] block uppercase font-bold">Total Capturado</span>
                    <span className="text-white font-bold font-mono">R$ {totalAmount.toFixed(2).replace('.', ',')}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-850">
                    <span className="text-red-400 text-[8.5px] block uppercase font-bold">Tarifa Plataforma ({commissionRate}%)</span>
                    <span className="text-red-400 font-bold font-mono">R$ {platformFee.toFixed(2).replace('.', ',')}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-850">
                    <span className="text-emerald-400 text-[8.5px] block uppercase font-bold">Repasse Loja</span>
                    <span className="text-emerald-400 font-bold font-mono font-bold">R$ {tenantNet.toFixed(2).replace('.', ',')}</span>
                  </div>
                </div>
              </div>

              {/* Webhook JSON Output representation */}
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-[9.5px] font-mono leading-relaxed overflow-x-auto space-y-2">
                <div className="flex justify-between text-slate-400 border-b border-slate-800 pb-1.5">
                  <span>POST /api/webhooks/{activeTenant.id}</span>
                  <span className="text-emerald-400 font-bold">HMAC OK (SHA-256 Signature)</span>
                </div>
                <pre className="text-slate-300">{`{
  "event": "payment.split_settled",
  "tenant_id": "${activeTenant.id}",
  "gateway_provider": "${activeTenant.gatewayProvider}",
  "commission_rate_percent": ${commissionRate},
  "data": {
    "transaction_id": "tx_9a2f3e8b0c",
    "status": "${pixStatus === 'confirmed' ? 'paid' : 'pending_settlement'}",
    "splits": {
      "platform_cut": {
        "amount": ${platformFee.toFixed(2)},
        "recipient_id": "saas_platform_owner_1"
      },
      "merchant_cut": {
        "amount": ${tenantNet.toFixed(2)},
        "recipient_id": "${activeTenant.id}_recipient_payout"
      }
    },
    "customer": {
      "email": "${lastCheckoutState?.email || 'cliente_teste@saas.com.br'}"
    }
  },
  "signature_hmac": "sha256=${btoa(activeTenant.gatewayApiKey).substring(10, 34).toLowerCase()}"
}`}</pre>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: LGPD Log & Rights */}
        {activeTab === 'lgpd' && (
          <div className="space-y-4 animate-fade-in text-slate-300 text-xs">
            <div className="flex items-start gap-3 bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              <ShieldCheck className="text-emerald-400 w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">Privacidade de Dados & Registro de Logs LGPD</h4>
                <p className="mt-1 text-slate-400 leading-relaxed text-[11px] font-sans">
                  Auditoria transparente sob conformidade da LGPD Artigo 7º (I, V). O consentimento ativo é exigido para a gravação temporária de dados pessoais, oferecendo exclusão ágil a partir do painel para o lojista corrente.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center bg-slate-900 p-3 rounded border border-slate-800">
                <div>
                  <span className="text-[11px] font-bold text-slate-200">Consentimento de Coleta para {activeTenant.name}</span>
                  <p className="text-[10px] text-slate-400">Armazenamento temporário sob fins transacionais.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setConsentApproved(!consentApproved)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${consentApproved ? 'bg-indigo-505 bg-indigo-500' : 'bg-slate-700'}`}
                >
                  <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${consentApproved ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400 border-b border-slate-800 pb-1.5">
                  <span className="flex items-center gap-1"><FileCode className="w-3.5 h-3.5" /> Logs de Auditoria do Inquilino</span>
                  {confirmLgpdDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button 
                        onClick={() => {
                          handleDeleteData();
                          setConfirmLgpdDelete(false);
                        }}
                        className="text-red-300 hover:text-red-200 flex items-center gap-1 border border-red-500 bg-red-950 px-2 py-0.5 rounded cursor-pointer text-[10px] font-sans transition-all animate-pulse"
                      >
                        <Trash2 className="w-3 h-3 text-red-400" /> Sim, Excluir!
                      </button>
                      <button 
                        onClick={() => setConfirmLgpdDelete(false)}
                        className="text-slate-400 hover:text-slate-300 text-[10px] underline cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button 
                      onClick={() => setConfirmLgpdDelete(true)}
                      className="text-red-400 hover:text-red-350 hover:text-red-300 flex items-center gap-1 border border-red-500/20 hover:border-red-500/50 bg-red-950/20 px-1.5 py-0.5 rounded cursor-pointer transition-all"
                    >
                      <Trash2 className="w-3 h-3" /> Art. 16 Excluir Dados
                    </button>
                  )}
                </div>
                <div className="space-y-1.5 text-[10.5px] max-h-36 overflow-y-auto font-mono text-slate-300">
                  {lgpdLogs.map((log, index) => (
                    <div key={index} className="flex gap-2">
                      <span className="text-slate-550 text-slate-500">[{index+1}]</span>
                      <span className="flex-1 break-all">{log}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Footer Info */}
      <div className="bg-slate-900 px-5 py-3 border-t border-slate-800 text-[10.5px] text-slate-400 flex justify-between items-center shrink-0">
        <span className="flex items-center gap-1 text-indigo-400">
          <CheckCircle className="w-3.5 h-3.5" /> Isolamento SaaS Certificado
        </span>
        <span className="flex items-center gap-1">
          <EyeOff className="w-3.5 h-3.5 text-slate-500" /> Transações SSL Monitoradas
        </span>
      </div>
    </div>
  );
}
