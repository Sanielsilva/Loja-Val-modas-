/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Search, 
  SlidersHorizontal, 
  Sparkles, 
  TrendingUp, 
  Layers, 
  Wifi, 
  Battery, 
  X, 
  Heart, 
  Check, 
  Smartphone, 
  Code,
  ShieldCheck,
  CheckCircle,
  Clock,
  Shirt,
  HelpCircle,
  Menu,
  EyeOff,
  QrCode,
  Share2
} from 'lucide-react';
import { Product, CartItem, Coupon, OrderState, Tenant } from './types';
import { PRODUCTS, INITIAL_TENANTS } from './data/products';
import ProductDetails from './components/ProductDetails';
import CartDrawer from './components/CartDrawer';
import CheckoutFlow from './components/CheckoutFlow';
import TechDashboard from './components/TechDashboard';
import { collection, onSnapshot, doc, setDoc, getDocs, deleteDoc, writeBatch } from 'firebase/firestore';
import { db, auth } from './firebase';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('[Firebase Error] ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function hexToRgb(hex: string) {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hex.replace(shorthandRegex, (_, r, g, b) => r + r + g + g + b + b);
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
  return result 
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '192, 92, 62';
}

export default function App() {
  // Online Dynamic Sync Engine (SaaS Matriz Real-Time Sync)
  const [clientId] = useState(() => 'client-' + Math.random().toString(36).substring(2, 11));
  const [localLastUpdated, setLocalLastUpdated] = useState<number>(() => {
    const saved = localStorage.getItem('saas_last_updated');
    if (saved) {
      const parsed = parseInt(saved, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  });
  const [localRevision, setLocalRevision] = useState<number>(() => {
    const saved = localStorage.getItem('saas_revision');
    if (saved) {
      const parsed = parseInt(saved, 10);
      return isNaN(parsed) ? 1 : parsed;
    }
    return 1;
  });

  const tenantsRef = React.useRef<Tenant[]>([]);
  const productsRef = React.useRef<Product[]>([]);
  const localLastUpdatedRef = React.useRef<number>(localLastUpdated);
  const localRevisionRef = React.useRef<number>(localRevision);

  const broadcastLocalUpdate = (type: 'PRODUCTS_UPDATED' | 'TENANTS_UPDATED', payload: any) => {
    try {
      const channel = new BroadcastChannel('saas_sync_channel');
      channel.postMessage({
        type,
        payload,
        lastUpdated: Date.now(),
        revision: localRevision + 1,
        senderId: clientId
      });
      channel.close();
    } catch (e) {
      // Safe skip
    }
  };

  useEffect(() => {
    if (localLastUpdated > 0) {
      localStorage.setItem('saas_last_updated', localLastUpdated.toString());
    }
  }, [localLastUpdated]);

  useEffect(() => {
    if (localRevision > 0) {
      localStorage.setItem('saas_revision', localRevision.toString());
    }
  }, [localRevision]);

  const cleanObject = (obj: any): any => {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(cleanObject);
    }
    const clean: any = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined) {
        clean[key] = cleanObject(val);
      }
    }
    return clean;
  };

  const syncWithServer = async (newTenants: Tenant[], newProducts: Product[]) => {
    try {
      // 1. Sync local memory express backup
      fetch('/api/tenants-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tenants: newTenants,
          products: newProducts,
          clientId
        })
      }).catch(_ => {});

      // 2. Real-time Firebase Online Firestore integration with writeBatch (Fully Atomic & High-Speed!)
      const nextTime = Date.now();
      const nextRevision = localRevisionRef.current + 1;

      const batch = writeBatch(db);

      // Add tenant writes to transaction batch ONLY for modified or new tenants!
      const prevTenantsMap = new Map((tenantsRef.current || []).map(t => [t.id, t]));
      for (const tenant of newTenants) {
        const prevT = prevTenantsMap.get(tenant.id);
        if (!prevT || JSON.stringify(prevT) !== JSON.stringify(tenant)) {
          batch.set(doc(db, 'tenants', tenant.id), cleanObject(tenant));
          console.log(`[Firebase Sync] Writing tenant ${tenant.id} due to changes or creation.`);
        }
      }

      // Add product writes to transaction batch ONLY for modified or new products!
      const prevProductsMap = new Map((productsRef.current || []).map(p => [p.id, p]));
      for (const p of newProducts) {
        const prevP = prevProductsMap.get(p.id);
        if (!prevP || JSON.stringify(prevP) !== JSON.stringify(p)) {
          batch.set(doc(db, 'products', p.id), cleanObject(p));
          console.log(`[Firebase Sync] Writing product ${p.id} due to changes or creation.`);
        }
      }

      // Identify and add product deletions in-memory (No network reads!)
      const activeProdIds = new Set(newProducts.map(p => p.id));
      if (productsRef.current) {
        productsRef.current.forEach(prevP => {
          if (!activeProdIds.has(prevP.id)) {
            batch.delete(doc(db, 'products', prevP.id));
          }
        });
      }

      // Identify and add tenant deletions in-memory (No network reads!)
      const activeTenantIds = new Set(newTenants.map(t => t.id));
      if (tenantsRef.current) {
        tenantsRef.current.forEach(prevT => {
          if (!activeTenantIds.has(prevT.id)) {
            batch.delete(doc(db, 'tenants', prevT.id));
          }
        });
      }

      // Write system sync state inside the same atomic batch to trigger unified real-time notifications
      batch.set(doc(db, 'system', 'syncState'), {
        lastUpdated: nextTime,
        revision: nextRevision,
        lastSenderId: clientId
      });

      // Transmit all modifications in a single high-speed database call!
      await batch.commit();

      setLocalLastUpdated(nextTime);
      localLastUpdatedRef.current = nextTime;
      setLocalRevision(nextRevision);
      localRevisionRef.current = nextRevision;
    } catch (err) {
      console.warn('Real-time database sync write execution fail:', err);
    }
  };

  // Mobile client states
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Multi-Tenant Isolation States (Pilar 1 e 2)
  const [tenants, setTenants] = useState<Tenant[]>(() => {
    const saved = localStorage.getItem('saas_tenants');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_TENANTS;
      }
    }
    return INITIAL_TENANTS;
  });

  // Catalog storage state
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('saas_products');
    return saved ? JSON.parse(saved) : PRODUCTS;
  });

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('saas_products', JSON.stringify(products));
  }, [products]);

  // Centralized safety check to ensure other tenants are always in parity with the SaaS Matriz ('tenant-val-modas')
  const forceSyncMatrizProducts = (currentProducts: Product[], currentTenants: Tenant[]) => {
    const matrizProducts = currentProducts.filter(p => p.tenant_id === 'tenant-val-modas');
    const otherTenants = currentTenants.filter(t => t.id !== 'tenant-val-modas');
    
    // Independent items: products in other tenants that are NOT clones of any active SaaS Matriz product
    const independentProducts = currentProducts.filter(p => {
      if (p.tenant_id === 'tenant-val-modas') return false;
      const isClone = otherTenants.some(t => 
        p.id.endsWith(`-${t.id}`) && 
        matrizProducts.some(mp => p.id === `${mp.id}-${t.id}`)
      );
      return !isClone;
    });

    // Create cloned versions of all active Matriz products for each other tenant, applying white-label theme colors
    const clonedProducts: Product[] = [];
    otherTenants.forEach(t => {
      matrizProducts.forEach(mp => {
        clonedProducts.push({
          ...mp,
          id: `${mp.id}-${t.id}`,
          tenant_id: t.id,
          colors: mp.colors.map(col => {
            if (col.name === 'Padrão' || col.name === 'Terracota' || col.name === 'Off-White') {
              return { name: 'Padrão', hex: t.colors.primary };
            }
            return col;
          })
        });
      });
    });

    return [...matrizProducts, ...independentProducts, ...clonedProducts];
  };

  const handleAddProduct = (newProd: Product) => {
    let updated = [newProd, ...products];
    if (newProd.tenant_id === 'tenant-val-modas') {
      updated = forceSyncMatrizProducts(updated, tenants);
    }
    setProducts(updated);
    broadcastLocalUpdate('PRODUCTS_UPDATED', updated);
    syncWithServer(tenants, updated);
  };

  const handleUpdateProduct = (id: string, updatedFields: Partial<Product>) => {
    const targetProduct = products.find(p => p.id === id);
    let updated = products.map(p => p.id === id ? { ...p, ...updatedFields } : p);

    if (targetProduct && targetProduct.tenant_id === 'tenant-val-modas') {
      updated = forceSyncMatrizProducts(updated, tenants);
    }

    setProducts(updated);
    broadcastLocalUpdate('PRODUCTS_UPDATED', updated);
    syncWithServer(tenants, updated);
  };

  const handleDeleteProduct = (id: string) => {
    const targetProduct = products.find(p => p.id === id);
    let updated = products.filter(p => p.id !== id);

    if (targetProduct && targetProduct.tenant_id === 'tenant-val-modas') {
      updated = forceSyncMatrizProducts(updated, tenants);
    }

    setProducts(updated);
    broadcastLocalUpdate('PRODUCTS_UPDATED', updated);
    syncWithServer(tenants, updated);
  };

  // Manual & Automatic synchronization trigger
  const handleForceSyncAll = (customProductsList?: Product[], customTenantsList?: Tenant[]) => {
    const listToSync = customProductsList || products;
    const tenantsList = customTenantsList || tenants;
    const synced = forceSyncMatrizProducts(listToSync, tenantsList);
    
    setProducts(synced);
    broadcastLocalUpdate('PRODUCTS_UPDATED', synced);

    if (customTenantsList) {
      setTenants(customTenantsList);
      localStorage.setItem('saas_tenants', JSON.stringify(customTenantsList));
      broadcastLocalUpdate('TENANTS_UPDATED', customTenantsList);
    }

    syncWithServer(tenantsList, synced);
  };

  const handleUpdateTenant = (id: string, updatedFields: Partial<Tenant>) => {
    const updated = tenants.map(t => t.id === id ? { ...t, ...updatedFields } : t);
    setTenants(updated);

    let updatedProducts = products;
    if (updatedFields.colors?.primary) {
      // Recalculate colors for cloned products of this tenant
      updatedProducts = products.map(p => {
        if (p.tenant_id === id && p.id.includes('-')) { // is a clone
          return {
            ...p,
            colors: p.colors.map(col => {
              if (col.name === 'Padrão' || col.name === 'Terracota' || col.name === 'Off-White') {
                return { name: 'Padrão', hex: updatedFields.colors!.primary };
              }
              return col;
            })
          };
        }
        return p;
      });
      setProducts(updatedProducts);
    }

    broadcastLocalUpdate('TENANTS_UPDATED', updated);
    if (updatedProducts !== products) {
      broadcastLocalUpdate('PRODUCTS_UPDATED', updatedProducts);
    }
    syncWithServer(updated, updatedProducts);
  };

  useEffect(() => {
    localStorage.setItem('saas_tenants', JSON.stringify(tenants));
  }, [tenants]);

  // Synchronize separate open tabs on the same browser instantly with zero network delay
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('saas_sync_channel');
      channel.onmessage = (event) => {
        if (event.data && event.data.senderId !== clientId) {
          const { type, payload, lastUpdated: msgLastUpdated, revision: msgRevision } = event.data;
          if (type === 'PRODUCTS_UPDATED' && payload) {
            setProducts(payload);
          }
          if (type === 'TENANTS_UPDATED' && payload) {
            setTenants(payload);
          }
          if (msgLastUpdated) {
            setLocalLastUpdated(msgLastUpdated);
            localLastUpdatedRef.current = msgLastUpdated;
          }
          if (msgRevision) {
            setLocalRevision(msgRevision);
            localRevisionRef.current = msgRevision;
          }
        }
      };
    } catch (e) {
      console.warn('BroadcastChannel failed to initialize', e);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'saas_products' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setProducts(parsed);
        } catch (_) {}
      }
      if (e.key === 'saas_tenants' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setTenants(parsed);
        } catch (_) {}
      }
      if (e.key === 'saas_last_updated' && e.newValue) {
        try {
          const parsed = parseInt(e.newValue, 10);
          if (!isNaN(parsed)) {
            setLocalLastUpdated(parsed);
            localLastUpdatedRef.current = parsed;
          }
        } catch (_) {}
      }
      if (e.key === 'saas_revision' && e.newValue) {
        try {
          const parsed = parseInt(e.newValue, 10);
          if (!isNaN(parsed)) {
            setLocalRevision(parsed);
            localRevisionRef.current = parsed;
          }
        } catch (_) {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        channel.close();
      }
    };
  }, [clientId]);

  // Update references to current state to prevent the polling interval from being cleared/reset on every render
  useEffect(() => {
    tenantsRef.current = tenants;
  }, [tenants]);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    localLastUpdatedRef.current = localLastUpdated;
  }, [localLastUpdated]);

  useEffect(() => {
    localRevisionRef.current = localRevision;
  }, [localRevision]);

  // High-speed real-time Firestore listeners manage visibility change, window focus, and connection resumption natively. We do not need a redundant heavy getDocs manual pull!

  // 3. Real-time sub-second collection-level synchronization (Direct & lag-free push!)
  useEffect(() => {
    let isMounted = true;

    console.log('[Firebase] Initializing real-time online collection listeners...');

    const sortProductsLogically = (list: Product[]): Product[] => {
      const originalIdsMap = new Map(PRODUCTS.map((p, idx) => [p.id, idx]));
      return [...list].sort((a, b) => {
        const baseA = a.id.split('-tenant-')[0];
        const baseB = b.id.split('-tenant-')[0];

        const idxA = originalIdsMap.get(baseA);
        const idxB = originalIdsMap.get(baseB);

        if (idxA !== undefined && idxB !== undefined) {
          if (idxA !== idxB) return idxA - idxB;
          return a.id.localeCompare(b.id);
        } else if (idxA !== undefined) {
          return 1; // Template products go last relative to custom created products
        } else if (idxB !== undefined) {
          return -1; // Template products go last relative to custom created products
        } else {
          // Custom created products sorted chronologically (newest first)
          const getTimestamp = (id: string) => {
            const parts = id.split('-');
            const val = parseFloat(parts[parts.length - 1]);
            return isNaN(val) ? 0 : val;
          };
          const tA = getTimestamp(a.id);
          const tB = getTimestamp(b.id);
          if (tA !== tB) return tB - tA;
          return a.id.localeCompare(b.id);
        }
      });
    };

    const unsubscribeTenants = onSnapshot(collection(db, 'tenants'), (snapshot) => {
      if (!isMounted) return;
      
      const firestoreTenantsState: Tenant[] = [];
      snapshot.forEach(docSnap => {
        const raw = docSnap.data() as Tenant;
        firestoreTenantsState.push({
          ...raw,
          id: docSnap.id
        });
      });

      // Maintain visual order
      firestoreTenantsState.sort((a, b) => a.id.localeCompare(b.id));

      console.log('[Firebase] Real-time Tenant updates received! Propagating instantly.');
      setTenants(firestoreTenantsState);
      localStorage.setItem('saas_tenants', JSON.stringify(firestoreTenantsState));
    }, (error) => {
      console.warn('Firestore Tenants snapshot listener encountered an error:', error);
    });

    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      if (!isMounted) return;

      const firestoreProductsState: Product[] = [];
      snapshot.forEach(docSnap => {
        const raw = docSnap.data() as Product;
        firestoreProductsState.push({
          ...raw,
          id: docSnap.id
        });
      });

      const sortedProducts = sortProductsLogically(firestoreProductsState);

      console.log('[Firebase] Real-time Product updates received! Propagating instantly.');
      setProducts(sortedProducts);
      localStorage.setItem('saas_products', JSON.stringify(sortedProducts));
    }, (error) => {
      console.warn('Firestore Products snapshot listener encountered an error:', error);
    });

    const unsubscribeSystem = onSnapshot(doc(db, 'system', 'syncState'), (docSnap) => {
      if (!isMounted) return;
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.lastUpdated && data.lastUpdated !== localLastUpdatedRef.current) {
          if (data.lastSenderId !== clientId) {
            setLocalLastUpdated(data.lastUpdated);
            localLastUpdatedRef.current = data.lastUpdated;
            if (data.revision) {
               setLocalRevision(data.revision);
               localRevisionRef.current = data.revision;
            }
          }
        }
      }
    }, (error) => {
      console.warn('Firestore System sync state listener encountered an error:', error);
    });

    // We can also have an instant bootstrap fetch on mount from Firestore
    const runInstantDbFetch = async () => {
      try {
        const tenantsSnap = await getDocs(collection(db, 'tenants'));
        const productsSnap = await getDocs(collection(db, 'products'));
        
        // Zero state bootstrap check: if BOTH collections are completely blank, initialize online seeds!
        if (tenantsSnap.empty && productsSnap.empty) {
          console.log('[Firebase] First-time startup: Database is completely empty. Seeding templates...');
          await syncWithServer(INITIAL_TENANTS, PRODUCTS);
          return;
        }

        if (!tenantsSnap.empty && isMounted) {
          const fetchedTenants: Tenant[] = [];
          tenantsSnap.forEach(d => {
            const raw = d.data() as Tenant;
            fetchedTenants.push({
              ...raw,
              id: d.id
            });
          });
          fetchedTenants.sort((a, b) => a.id.localeCompare(b.id));
          setTenants(fetchedTenants);
          localStorage.setItem('saas_tenants', JSON.stringify(fetchedTenants));
        }
        if (!productsSnap.empty && isMounted) {
          const fetchedProducts: Product[] = [];
          productsSnap.forEach(d => {
            const raw = d.data() as Product;
            fetchedProducts.push({
              ...raw,
              id: d.id
            });
          });
          const sortedProducts = sortProductsLogically(fetchedProducts);
          setProducts(sortedProducts);
          localStorage.setItem('saas_products', JSON.stringify(sortedProducts));
        }
      } catch (err) {
        console.warn('Failed instant Firestore bootstrap on mount:', err);
      }
    };
    runInstantDbFetch();

    return () => {
      isMounted = false;
      unsubscribeTenants();
      unsubscribeProducts();
      unsubscribeSystem();
    };
  }, [clientId]);

  const [activeTenantId, setActiveTenantId] = useState<string>('tenant-val-modas');
  const [tenantChangeAlert, setTenantChangeAlert] = useState<string | null>(null);
  const activeTenant = tenants.find(t => t.id === activeTenantId) || tenants[0];

  const handleAddTenant = (newTenant: Tenant) => {
    const updated = [...tenants, newTenant];
    setTenants(updated);
    
    // Auto-clone all products belonging to the Matriz (tenant-val-modas) into this new tenant!
    const matrizProducts = products.filter(p => p.tenant_id === 'tenant-val-modas');
    if (matrizProducts.length > 0) {
      const clonedProducts = matrizProducts.map(p => ({
        ...p,
        id: `${p.id}-${newTenant.id}`,
        tenant_id: newTenant.id,
        colors: p.colors.map(col => {
          if (col.name === 'Padrão' || col.name === 'Terracota' || col.name === 'Off-White') {
            return { name: 'Padrão', hex: newTenant.colors.primary };
          }
          return col;
        })
      }));
      const updatedProducts = [...products, ...clonedProducts];
      setProducts(updatedProducts);
      broadcastLocalUpdate('TENANTS_UPDATED', updated);
      broadcastLocalUpdate('PRODUCTS_UPDATED', updatedProducts);
      syncWithServer(updated, updatedProducts);
    } else {
      broadcastLocalUpdate('TENANTS_UPDATED', updated);
      syncWithServer(updated, products);
    }
  };
  
  // Advanced catalog filter states
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string | null>(null);
  const [selectedColorFilter, setSelectedColorFilter] = useState<string | null>(null);
  const [selectedCollectionFilter, setSelectedCollectionFilter] = useState<string | null>(null);
  const [priceRangeFilter, setPriceRangeFilter] = useState<number>(500);
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  // Layout navigation states
  const [showCartDrawer, setShowCartDrawer] = useState(false);
  const [showSaaSConsole, setShowSaaSConsole] = useState(false);
  const [showSaaSPasswordModal, setShowSaaSPasswordModal] = useState(false);
  const [saasPassword, setSaaSPassword] = useState('');
  const [saasPasswordError, setSaaSPasswordError] = useState(false);
  const [showAddToCartQuestion, setShowAddToCartQuestion] = useState(false);
  const [is3DMode, setIs3DMode] = useState(true);
  const [isCheckoutMode, setIsCheckoutMode] = useState(false);
  const [orderCompleteState, setOrderCompleteState] = useState<any | null>(null);
  const [lastCheckoutParams, setLastCheckoutParams] = useState<any | null>(null);

  // Accessible Dark/Light Mode and Bold Text States
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('saas_dark_mode');
    return saved !== 'false'; // Defaults to true (noturno / dark style)
  });
  const isBoldText = false;

  useEffect(() => {
    localStorage.setItem('saas_dark_mode', String(isDarkMode));
  }, [isDarkMode]);
  
  // Visual state to display the shareable app QR Code
  const [showStoreQrModal, setShowStoreQrModal] = useState(false);
  const [copiedStoreLink, setCopiedStoreLink] = useState(false);
  
  // Real-time dynamic clock state inside mobile frame
  const [timeStr, setTimeStr] = useState('23:12');

  const handleVerifySaaSPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (saasPassword === 'San1') {
      setSaaSPassword('');
      setSaaSPasswordError(false);
      setShowSaaSPasswordModal(false);
      setShowSaaSConsole(true);
    } else {
      setSaaSPasswordError(true);
    }
  };

  // Integrations tracking for Tech Dashboard Console logs
  const [pixStatus, setPixStatus] = useState<'pending' | 'processing' | 'confirmed'>('pending');
  const [checkoutToken, setCheckoutToken] = useState<string | null>(null);

  useEffect(() => {
    // Dynamic Clock ticking update
    const updateTime = () => {
      const d = new Date();
      const hrs = d.getHours().toString().padStart(2, '0');
      const mins = d.getMinutes().toString().padStart(2, '0');
      setTimeStr(`${hrs}:${mins}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Sync simulated webhook to pay Pix from outer TechDashboard controller
  const handleSimulateWebhook = () => {
    if (pixStatus === 'confirmed') return;
    setPixStatus('processing');
    
    setTimeout(() => {
      setPixStatus('confirmed');
    }, 1500);
  };

  // Add Item to cart logic
  const handleAddToCart = (product: Product, color: string, size: string) => {
    const itemUniqueId = `${product.id}-${color}-${size}`;
    setCart(prev => {
      const matchIdx = prev.findIndex(item => item.id === itemUniqueId);
      if (matchIdx > -1) {
        const updated = [...prev];
        updated[matchIdx].quantity += 1;
        return updated;
      } else {
        return [...prev, {
          id: itemUniqueId,
          product,
          selectedColor: color,
          selectedSize: size,
          quantity: 1
        }];
      }
    });
    // Trigger action selection dialog
    setShowAddToCartQuestion(true);
  };

  // Delete/Update cart selectors
  const handleUpdateQuantity = (id: string, newQty: number) => {
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: newQty } : item));
  };

  const handleRemoveItem = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  // Heart Favorite toggling
  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Triggers one-page secure checkout
  const handleOnCheckout = (shippingCost: number, coupon: Coupon | null, cep: string) => {
    const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
    const discount = coupon 
      ? (coupon.discountType === 'percentage' ? (subtotal * coupon.value) / 100 : coupon.value)
      : 0;

    setLastCheckoutParams({
      subtotal,
      shippingCost,
      discount,
      coupon,
      cep,
      total: subtotal + shippingCost - discount
    });
    
    setIsCheckoutMode(true);
    setShowCartDrawer(false);
    setPixStatus('pending'); // Reset state of scan
  };

  const handleOrderComplete = (order: OrderState, method: string, token: string | null) => {
    setOrderCompleteState({
      order,
      method,
      token,
      details: lastCheckoutParams,
      code: `VAL-${Math.floor(100000 + Math.random() * 900000)}`
    });
    // Clear cart
    setCart([]);
  };

  const handleRestartFullApp = () => {
    setOrderCompleteState(null);
    setIsCheckoutMode(false);
    setSelectedProduct(null);
    setCheckoutToken(null);
    setPixStatus('pending');
  };

  // Tratamento de transição entre Tenants e esvaziamento assertivo do carrinho (Pilar 3)
  const handleTenantChange = (tenantId: string) => {
    if (cart.length > 0) {
      setCart([]);
      setTenantChangeAlert('Carrinho esvaziado para isolamento de dados do novo inquilino.');
      setTimeout(() => setTenantChangeAlert(null), 3500);
    }
    setActiveTenantId(tenantId);
    setSelectedProduct(null);
    setIsCheckoutMode(false);
    setOrderCompleteState(null);
  };

  // Filter core logic
  const filteredProducts = products.filter(prod => {
    // Isolamento de dados por Tenant na consulta NoSQL simulada (Pilar 1 e 2)
    if (prod.tenant_id !== activeTenantId) return false;

    const matchesSearch = prod.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          prod.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'todos' || prod.category === selectedCategory;
    const matchesSize = !selectedSizeFilter || prod.sizes.includes(selectedSizeFilter as any);
    const matchesColor = !selectedColorFilter || prod.colors.some(c => c.name === selectedColorFilter);
    const matchesCollection = !selectedCollectionFilter || prod.collection === selectedCollectionFilter;
    const matchesPrice = prod.price <= priceRangeFilter;

    return matchesSearch && matchesCategory && matchesSize && matchesColor && matchesCollection && matchesPrice;
  });

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Available unique filter pools for UI controls
  const allSizes = Array.from(
    new Set(products.filter(p => p.tenant_id === activeTenant.id).flatMap(p => p.sizes))
  ).sort((a: string, b: string) => {
    const aNum = parseInt(a, 10);
    const bNum = parseInt(b, 10);
    if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
    const order: Record<string, number> = { PP: 1, P: 2, M: 3, G: 4, GG: 5 };
    return (order[a] || 99) - (order[b] || 99);
  });
  const allCollections = ['Inverno 2026', 'Essenciais', 'Alfaiataria Chic', 'Noite Glam'];
  const allColors = ['Terracota', 'Off-White', 'Petróleo', 'Verde Esmeralda', 'Negro Classic', 'Fúcsia', 'Areia Off', 'Verde Oliva', 'Preto Coal', 'Ocre Warm', 'Cinza Mescla', 'Off Creme', 'Rubi Deep', 'Black Velvet'];

  return (
    <div className="min-h-screen bg-slate-50 flex justify-center items-start text-slate-800 antialiased font-sans">
      
      {/* Inject Dynamic CSS Theme Variables (Pilar 2 - White Labeling) */}
      <style>{`
        :root {
          --tenant-primary-color: ${activeTenant.colors.primary};
          --tenant-secondary-color: ${activeTenant.colors.secondary};
          --tenant-accent-color: ${activeTenant.colors.accent};
        }

        /* High efficiency bold readability overrides */
        ${isBoldText ? `
          .bold-typography,
          .bold-typography *,
          .bold-typography input,
          .bold-typography select,
          .bold-typography textarea,
          .bold-typography button,
          .bold-typography span,
          .bold-typography p,
          .bold-typography div,
          .bold-typography h1,
          .bold-typography h2,
          .bold-typography h3,
          .bold-typography strong {
            font-weight: 750 !important;
          }
        ` : ''}

        .accent-tenant-primary {
          accent-color: var(--tenant-primary-color);
        }
        .focus-border-tenant-primary:focus {
          border-color: var(--tenant-primary-color) !important;
          outline: none;
        }
        .bg-tenant-primary {
          background-color: var(--tenant-primary-color) !important;
          ${is3DMode ? `
            background-image: linear-gradient(135deg, var(--tenant-secondary-color) 0%, var(--tenant-primary-color) 100%) !important;
            box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.45), 0 5px 12px rgba(0, 0, 0, 0.15) !important;
            border: 1px solid rgba(0, 0, 0, 0.05) !important;
          ` : ''}
        }
        .bg-tenant-primary-10 {
          background-color: rgba(${hexToRgb(activeTenant.colors.primary)}, 0.1) !important;
        }
        .text-tenant-primary {
          color: var(--tenant-primary-color) !important;
        }
        .border-tenant-primary {
          border-color: var(--tenant-primary-color) !important;
        }
        .ring-tenant-primary {
          --tw-ring-color: var(--tenant-primary-color) !important;
        }

        /* Modern 3D physical-styled buttons and cards globally */
        .btn-3d {
          transition: all 0.12s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          cursor: pointer;
          ${is3DMode ? `
            text-shadow: 0 1px 1.5px rgba(0,0,0,0.2) !important;
            box-shadow: 
              0 4px 0 0 rgba(0, 0, 0, 0.15),
              0 8px 16px -4px rgba(0, 0, 0, 0.15),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.45),
              inset 0 -1px 0 0 rgba(0, 0, 0, 0.15) !important;
          ` : ''}
        }
        .btn-3d:active {
          ${is3DMode ? `
            transform: translateY(3px) !important;
            box-shadow: 
              0 1px 0 0 rgba(0, 0, 0, 0.15),
              0 2px 4px -1px rgba(0, 0, 0, 0.08),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.2) !important;
          ` : ''}
        }

        .btn-3d-theme {
          transition: all 0.1s ease;
          cursor: pointer;
          ${is3DMode ? `
            border: 1px solid rgba(0, 0, 0, 0.08) !important;
            box-shadow: 
              0 4.5px 0 0 rgba(0, 0, 0, 0.18),
              0 6px 12px rgba(0, 0, 0, 0.12),
              inset 0 1px 0 rgba(255, 255, 255, 0.4) !important;
            background-image: linear-gradient(to bottom, rgba(255,255,255,0.15), rgba(0,0,0,0.06)) !important;
          ` : ''}
        }
        .btn-3d-theme:active {
          ${is3DMode ? `
            transform: translateY(3.5px) !important;
            box-shadow: 
              0 1px 0 0 rgba(0, 0, 0, 0.15),
              0 2px 4px rgba(0, 0, 0, 0.1),
              inset 0 1px 0 rgba(255, 255, 255, 0.15) !important;
          ` : ''}
        }

        .card-3d-view {
          transition: transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.25s ease;
          ${is3DMode ? `
            box-shadow: 
              0 12px 24px -6px rgba(0, 0, 0, 0.06),
              0 8px 12px -8px rgba(0, 0, 0, 0.04),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.8),
              0 1px 1px 0 rgba(0, 0, 0, 0.01) !important;
            border: 1px solid rgba(226, 232, 240, 0.9) !important;
          ` : ''}
        }
        .card-3d-view:hover {
          ${is3DMode ? `
            transform: translateY(-5px) scale(1.02) !important;
            box-shadow: 
              0 24px 38px -10px rgba(0, 0, 0, 0.09),
              0 14px 20px -12px rgba(0, 0, 0, 0.05),
              inset 0 1.5px 0 0 rgba(255, 255, 255, 0.9) !important;
          ` : ''}
        }

        /* Override modern black and gold styles for white simulator sections */
        .phone-frame-container {
          background-color: #030303 !important;
          color: #ffffff !important;
          border-color: rgba(255, 255, 255, 0.15) !important;
        }
        .phone-frame-container .bg-white,
        .phone-frame-container .bg-slate-50,
        .phone-frame-container .bg-slate-100,
        .phone-frame-container .bg-slate-150,
        .phone-frame-container .bg-slate-200/50,
        .phone-frame-container .bg-white\/95,
        .phone-frame-container .bg-white\/90,
        .phone-frame-container .bg-white\/80 {
          background-color: #000000 !important;
          color: #ffffff !important;
        }

        /* High contrast crisp white/slate lines */
        .phone-frame-container .border-slate-100,
        .phone-frame-container .border-slate-150,
        .phone-frame-container .border-slate-200,
        .phone-frame-container .divide-slate-100 > * {
          border-color: rgba(255, 255, 255, 0.15) !important;
        }

        /* Interactive category elements */
        .phone-frame-container .bg-slate-50.border-slate-150,
        .phone-frame-container button.border-slate-150,
        .phone-frame-container button.bg-slate-50 {
          background-color: #09090c !important;
          border-color: rgba(255, 255, 255, 0.2) !important;
          color: #ffffff !important;
        }
        .phone-frame-container .bg-slate-50.border-slate-150:hover,
        .phone-frame-container button.border-slate-150:hover {
          border-color: #ffffff !important;
          color: #ffffff !important;
        }

        /* Dark themed form inputs with high contrast white boundaries */
        .phone-frame-container input,
        .phone-frame-container textarea,
        .phone-frame-container select {
          background-color: #050507 !important;
          border-color: rgba(255, 255, 255, 0.25) !important;
          color: #ffffff !important;
        }
        .phone-frame-container input::placeholder,
        .phone-frame-container textarea::placeholder {
          color: #94a3b8 !important;
        }

        /* All standard grey/slate text and title references forced to solid high-contrast bright white */
        .phone-frame-container .text-slate-900,
        .phone-frame-container .text-slate-950,
        .phone-frame-container .text-slate-800,
        .phone-frame-container .text-slate-700,
        .phone-frame-container .text-slate-600,
        .phone-frame-container .text-slate-500,
        .phone-frame-container .text-slate-400,
        .phone-frame-container .text-slate-300,
        .phone-frame-container .text-slate-200,
        .phone-frame-container h1,
        .phone-frame-container h2,
        .phone-frame-container h3,
        .phone-frame-container h4,
        .phone-frame-container p,
        .phone-frame-container span:not(.font-mono),
        .phone-frame-container label {
          color: #ffffff !important;
        }

        /* Exclusive high-contrast highlight elements */
        .phone-frame-container .text-slate-950.font-display,
        .phone-frame-container .font-display.font-bold,
        .phone-frame-container .text-amber-900,
        .phone-frame-container .text-amber-600,
        .phone-frame-container .text-[#0c0d0e] {
          color: #ffffff !important;
        }

        /* High-contrast pitch black realistic 3D controls */
        .phone-frame-container .card-3d-view {
          background-color: #040405 !important;
          border: 1px solid rgba(255, 255, 255, 0.2) !important;
          box-shadow: 
            0 8px 16px rgba(0, 0, 0, 0.9),
            inset 0 1px 0 rgba(255, 255, 255, 0.05) !important;
        }
        .phone-frame-container .card-3d-view:hover {
          border-color: #ffffff !important;
          box-shadow: 
            0 14px 28px rgba(0, 0, 0, 0.95),
            inset 0 1px 0 rgba(255, 255, 255, 0.1) !important;
        }

        /* Floating layout overlays and modular drawers */
        .phone-frame-container .bg-white.rounded-3xl,
        .phone-frame-container .bg-white.rounded-t-3xl,
        .phone-frame-container .w-80.bg-white,
        .phone-frame-container .bg-white\/95,
        .phone-frame-container .bg-white\/90 {
          background-color: #020202 !important;
          border: 1px solid rgba(255, 255, 255, 0.25) !important;
          color: #ffffff !important;
        }

        /* Sub-info layout */
        .phone-frame-container .bg-tenant-primary-10 {
          background-color: rgba(255, 255, 255, 0.1) !important;
        }
        .phone-frame-container .text-tenant-primary {
          color: #ffffff !important;
        }

        /* Force overrides to keep content super clean and cohesive */
        .phone-frame-container .force-bg-white,
        .phone-frame-container .force-bg-light {
          background-color: #000000 !important;
        }
        .phone-frame-container .force-bg-dark-header {
          background-color: #000000 !important;
        }
        .phone-frame-container .force-text-black {
          color: #ffffff !important;
        }
        .phone-frame-container .force-text-white {
          color: #ffffff !important;
        }
        .phone-frame-container .force-border-black {
          border-color: rgba(255, 255, 255, 0.2) !important;
        }
      `}</style>

      {/* Main viewport: only the application itself, styled perfectly */}
      <div className={`w-full max-w-md min-h-screen bg-white shadow-2xl relative flex flex-col text-slate-800 overflow-hidden border-x border-slate-100 pb-0 ${isDarkMode ? 'phone-frame-container' : 'bg-slate-50 text-slate-900'} ${isBoldText ? 'bold-typography' : ''}`}>
        
        {/* TOP ACCESSIBILITY & THEME PREFERENCE BAR */}
        <div className="bg-slate-950 text-white/95 px-3 py-1.5 flex items-center justify-between border-b border-slate-800/80 text-[10px] shrink-0 font-sans tracking-wide z-40 select-none">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-[9px] text-white/60 tracking-wider">M-COMMERCE SECURE</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="flex items-center gap-1 bg-white/10 active:bg-white/25 border border-white/15 rounded-md px-2 py-0.5 transition-all font-bold cursor-pointer font-sans"
              title="Alternar Modo Noturno / Claro"
            >
              {isDarkMode ? '🌙 Noturno' : '☀️ Claro'}
            </button>
          </div>
        </div>
        
        {tenantChangeAlert && (
          <div className="absolute top-4 left-4 right-4 bg-slate-955 bg-slate-900 border border-amber-500/35 text-[11px] text-amber-300 p-2.5 rounded shadow-2xl flex items-center gap-2 z-50 animate-bounce font-sans">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
            <span className="flex-1">{tenantChangeAlert}</span>
          </div>
        )}
        
        {/* DYNAMIC SCREEN CONTENT DISPLAY */}
        {!activeTenant.active ? (
          /* SCREEN CASE: Inquilino Inativo (Bloqueado / Temporariamente Suspenso) */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-950/95 backdrop-blur-md animate-fade-in text-white font-sans">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center border border-red-500/20 mb-4 animate-bounce">
              <EyeOff className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="font-display font-medium text-lg text-red-500 uppercase tracking-wide font-bold">Serviço Suspenso</h3>
            <p className="text-[10px] text-red-400 font-mono uppercase tracking-wider mt-1">{activeTenant.name.toUpperCase()} INDUSTRIAL</p>
            <p className="text-xs text-slate-300 leading-relaxed mt-4 max-w-xs font-sans">
              Este aplicativo de faturamento white-label está temporariamente fora de serviço pela matriz administradora.
            </p>
            <div className="mt-8 pt-6 border-t border-slate-900 w-full text-[10px] text-slate-500 font-mono">
              SAAS MATRIZ SYSTEMS NETWORK
            </div>
            
            <button 
              onClick={() => {
                setSaaSPassword('');
                setSaaSPasswordError(false);
                setShowSaaSPasswordModal(true);
              }}
              className="mt-6 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-slate-800 font-sans text-xs font-bold text-white cursor-pointer transition-all border border-indigo-500 shadow-sm"
            >
              Acessar SaaS Matriz para Reabrir
            </button>
          </div>
        ) : orderCompleteState ? (
          /* SCREEN CASE: Transacional Success Feedback Board */
          <div className="flex-1 flex flex-col bg-white p-5 justify-between animate-fade-in text-left">
            <div className="my-auto space-y-4 text-center">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-emerald-600" />
              </div>
              
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 uppercase">Pedido Confirmado!</h3>
                <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-mono">Código: {orderCompleteState.code}</p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed font-sans px-2">
                Obrigado pela sua compra, <strong className="text-slate-950">{orderCompleteState.order.fullName}</strong>! Seu faturamento foi processado com sucesso em conformidade com as diretivas LGPD vigentes.
              </p>

              <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl text-left space-y-1 text-[11px] font-sans">
                <p className="font-bold text-[10px] text-slate-500 uppercase border-b border-indigo-100 pb-1 mb-1">Resumo Financeiro</p>
                <div className="flex justify-between">
                  <span>Método:</span>
                  <span className="font-semibold uppercase font-mono">{orderCompleteState.method === 'credit_card' ? 'Cartão de Crédito' : orderCompleteState.method}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Pago:</span>
                  <span className="font-bold text-amber-900">R$ {orderCompleteState.details.total.toFixed(2).replace('.', ',')}</span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Destino:</span>
                  <span>{orderCompleteState.order.city} - {orderCompleteState.order.state}</span>
                </div>
              </div>
            </div>

            <button 
              onClick={handleRestartFullApp}
              className="w-full bg-slate-900 hover:bg-black text-white font-display font-medium py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider text-center cursor-pointer transition-colors mt-4 shadow-md"
            >
              Voltar para a Loja
            </button>
          </div>
        ) : isCheckoutMode ? (
          /* SCREEN CASE: One-Page Checkout Step forms */
          <CheckoutFlow 
            cart={cart}
            subtotal={lastCheckoutParams?.subtotal || 0}
            shippingCost={lastCheckoutParams?.shippingCost || 0}
            discount={lastCheckoutParams?.discount || 0}
            appliedCoupon={lastCheckoutParams?.coupon || null}
            initialCep={lastCheckoutParams?.cep || ''}
            tenant={activeTenant}
            onBack={() => setIsCheckoutMode(false)}
            onOrderComplete={handleOrderComplete}
            onUpdateShippingCost={(newCost) => {
              setLastCheckoutParams(prev => prev ? {
                ...prev,
                shippingCost: newCost,
                total: prev.subtotal + newCost - prev.discount
              } : null);
            }}
            pixStatus={pixStatus}
            setPixStatus={setPixStatus}
            onGenerateToken={(tok) => setCheckoutToken(tok)}
          />
        ) : selectedProduct ? (
          /* SCREEN CASE: Product Expand details specifications */
          <ProductDetails 
            product={products.find(p => p.id === selectedProduct.id) || selectedProduct}
            onBack={() => setSelectedProduct(null)}
            onAddToCart={handleAddToCart}
          />
        ) : (
          /* SCREEN CASE: Custom Fashion Home Catalog Store */
          <div className="flex-1 flex flex-col h-full bg-white relative overflow-y-auto scrollbar-none">
            
            {/* Store Visual Home Header */}
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10 shrink-0">
              
              {/* BRAND MULTIPLIER SaaS COCKPIT ACTIVATION BADGE */}
              <button 
                onClick={() => {
                  setSaaSPassword('');
                  setSaaSPasswordError(false);
                  setShowSaaSPasswordModal(true);
                }}
                className="py-1 px-2.5 rounded-full hover:bg-slate-100 transition-all text-indigo-600 flex items-center gap-1 font-mono font-bold text-[9px] border border-indigo-200/50 bg-indigo-50/50 cursor-pointer shadow-sm shrink-0"
                title="Painel SaaS Matriz - Multiplicar e Gerenciar Lojas"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                <span className="text-indigo-700 font-sans">SaaS Matriz</span>
              </button>

              <button 
                onClick={() => setShowStoreQrModal(true)}
                className="flex items-center gap-1.5 bg-slate-50 border border-slate-150 rounded-full py-1 px-3 hover:bg-slate-100 transition-all text-slate-800 cursor-pointer shadow-xs max-w-[48%] shrink-0 active:scale-95 z-20"
                title="Compartilhar QR Code da Loja"
              >
                <QrCode className="w-3.5 h-3.5 text-tenant-primary animate-pulse shrink-0" />
                <span className="font-display font-black text-[10px] tracking-wide text-slate-900 uppercase truncate">
                  {activeTenant.name}
                </span>
              </button>
              
              {/* Shopping Basket top right item badge trigger bar */}
              <button 
                onClick={() => setShowCartDrawer(true)}
                className="p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer relative shrink-0"
              >
                <ShoppingBag className="w-5 h-5 text-slate-800" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-tenant-primary text-white font-bold text-[8px] w-4.5 h-4.5 rounded-full flex items-center justify-center animate-bounce shadow-sm font-mono border border-white">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>

            {/* Aesthetic hero banner with high-fashion look */}
            <div className="px-4 pt-3 shrink-0">
              <div className="relative h-28 rounded-2xl overflow-hidden bg-slate-100 border border-slate-150">
                <img 
                  src={activeTenant.bannerImage} 
                  alt={activeTenant.name} 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover brightness-[0.80]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/40 to-transparent p-4 flex flex-col justify-center text-left text-white font-sans">
                  <span className="text-[8px] bg-tenant-primary text-white font-bold px-1.5 py-0.5 rounded uppercase tracking-wider self-start mb-1 font-mono">
                    COLEÇÃO ATIVA
                  </span>
                  <h2 className="font-display font-bold text-xs tracking-tight uppercase">{activeTenant.name}</h2>
                  <p className="text-[9px] text-slate-300 mt-0.5">Luxo e alto desempenho M-Commerce.</p>
                </div>
              </div>
            </div>

            {/* Interactive QR Code APP Sharing promo block - Highly visible redundant touch point */}
            <div className="px-4 pt-2.5 shrink-0">
              <button
                onClick={() => setShowStoreQrModal(true)}
                className="w-full bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-slate-950 rounded-xl p-2.5 flex items-center justify-between cursor-pointer transition-all border border-amber-350 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 bg-slate-950/20 rounded-lg">
                    <QrCode className="w-4 h-4 text-slate-950" />
                  </div>
                  <div className="text-left font-sans">
                    <p className="text-[10px] font-black uppercase tracking-wider leading-none">Aplicativo Val Modas</p>
                    <p className="text-[8px] text-slate-800 font-medium leading-none mt-1">Clique aqui para ver e compartilhar o QR Code da loja!</p>
                  </div>
                </div>
                <div className="text-[8px] font-black uppercase tracking-widest bg-slate-950 text-amber-300 px-2 py-0.5 rounded-full animate-pulse shrink-0">
                  QR MODAL
                </div>
              </button>
            </div>



            {/* Search Bar dynamic filtering */}
            <div className="px-4 pt-3 shrink-0">
              <div className="relative font-sans">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 z-10" />
                <input 
                  type="text" 
                  placeholder="Pesquisar categoria ou peça..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-tenant-primary focus:outline-none focus:ring-1 focus:ring-tenant-primary rounded-xl pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none transition-all font-sans"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Horizontal category list toggles */}
            <div className="px-4 pt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0 font-sans">
              {[
                { id: 'todos', label: 'Todos' },
                { id: 'vestidos', label: 'Vestidos' },
                { id: 'blazers', label: 'Blazers' },
                { id: 'calcas', label: 'Calças' },
                { id: 'tricot', label: 'Tricot' },
                { id: 'croppeds', label: 'Croppeds' }
              ].map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1 rounded-full text-[10px] font-semibold tracking-wide whitespace-nowrap border transition-all cursor-pointer ${
                      isActive 
                        ? 'bg-tenant-primary border-transparent text-white font-bold' 
                        : 'bg-slate-50 border-slate-150 text-slate-600 hover:border-slate-350'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Active filters summary & Sliders toggle action banner */}
            <div className="px-4 pt-3.5 flex justify-between items-center shrink-0 font-sans font-sans">
              <span className="text-[10px] font-bold text-slate-800 tracking-wider uppercase flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-tenant-primary" />
                Peças Selecionadas ({filteredProducts.length})
              </span>
              <button
                onClick={() => setShowFiltersModal(true)}
                className="text-[9.5px] border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                Filtros
              </button>
            </div>

            {/* Grid Product Items Display Card layout */}
            <div className="p-4 grid grid-cols-2 gap-3 flex-1 font-sans">
              {filteredProducts.length === 0 ? (
                <div className="col-span-2 py-12 text-center text-slate-400 space-y-2">
                  <SlidersHorizontal className="w-8 h-8 opacity-40 mx-auto animate-pulse text-slate-600" />
                  <div>
                    <p className="font-semibold text-xs text-slate-700 uppercase">Nenhum Produto Encontrado</p>
                    <p className="text-[10px] text-slate-500 mt-1 max-w-[200px] mx-auto">Tente reajustar seus filtros avançados ou mude a busca.</p>
                  </div>
                </div>
              ) : (
                filteredProducts.map((prod) => {
                  const isFav = favorites.includes(prod.id);
                  return (
                    <div 
                      key={prod.id} 
                      onClick={() => setSelectedProduct(prod)}
                      className={`bg-white rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer group transition-all text-left relative ${
                        is3DMode 
                          ? 'card-3d-view' 
                          : 'border border-slate-150 hover:shadow-md'
                      }`}
                    >
                      {/* Favorite micro button overlay */}
                      <button
                        onClick={(e) => toggleFavorite(prod.id, e)}
                        className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-white/80 backdrop-blur-xs hover:bg-white text-slate-500 hover:text-red-500 shadow-sm transition-all"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'text-red-500 fill-current animate-pulse' : ''}`} />
                      </button>

                      {/* Promotional pill tag */}
                      {prod.originalPrice && (
                        <span className="absolute top-2.5 left-2.5 z-10 bg-red-650 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md uppercase font-mono shadow-xs">
                          % Off
                        </span>
                      )}

                      {/* HD static thumbnail image */}
                      <div className="w-full aspect-[4/5] overflow-hidden bg-slate-100 border-b border-slate-100 relative">
                        <img 
                          src={prod.images[0]} 
                          alt={prod.name} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>

                      {/* Metadata information details inside card body */}
                      <div className="p-2.5 space-y-1 font-sans">
                        <span className="text-[8.5px] text-slate-400 font-bold uppercase tracking-wide block">
                          {prod.collection}
                        </span>
                        <h3 className="text-[11px] font-bold text-slate-900 leading-tight line-clamp-1 font-sans">
                          {prod.name}
                        </h3>
                        
                        {/* Ratings */}
                        <div className="flex items-center gap-1 text-[9.5px] text-amber-500 font-bold">
                          <span>★</span>
                          <span className="text-slate-700 font-normal">{prod.rating}</span>
                        </div>

                        {/* Price lines */}
                        <div className="flex items-baseline gap-1 pt-0.5 font-sans">
                          <span className="text-[11.5px] font-bold text-slate-950 font-display">
                            R$ {prod.price.toFixed(2).replace('.', ',')}
                          </span>
                          {prod.originalPrice && (
                            <span className="text-[9.5px] line-through text-slate-400">
                              R$ {prod.originalPrice.toFixed(2).replace('.', ',')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Advanced Controls slide down filter modal component */}
        {showFiltersModal && (
          <div className="absolute inset-0 bg-black/60 z-35 flex flex-col justify-end animate-fade-in font-sans">
            <div className="absolute inset-0 block" onClick={() => setShowFiltersModal(false)} />
            <div className="bg-white rounded-t-3xl p-4 relative z-10 max-h-[80%] overflow-y-auto space-y-4 animate-slide-in text-left">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="font-display font-medium text-xs tracking-wider uppercase text-slate-900 font-bold">Filtros Avançados</span>
                <button 
                  onClick={() => setShowFiltersModal(false)}
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter fields list */}
              <div className="space-y-3 text-xs">
                {/* Price drag limit */}
                <div className="space-y-1.5 font-sans">
                  <span className="text-[10px] text-slate-700 font-bold uppercase block">Preço Máximo: R$ {priceRangeFilter.toFixed(2).replace('.', ',')}</span>
                  <input 
                    type="range" 
                    min={100} 
                    max={500} 
                    value={priceRangeFilter} 
                    onChange={(e) => setPriceRangeFilter(parseInt(e.target.value))}
                    className="w-full accent-tenant-primary cursor-pointer h-1.5 bg-slate-100 rounded-lg appearance-none"
                  />
                </div>

                {/* Collections filter dropdown select row */}
                <div className="space-y-1 font-sans">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Filtro de Coleção</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {allCollections.map((col) => {
                      const isSel = selectedCollectionFilter === col;
                      return (
                        <button
                          key={col}
                          onClick={() => setSelectedCollectionFilter(isSel ? null : col)}
                          className={`p-1.5 rounded-lg text-[9.5px] border cursor-pointer font-semibold ${
                            isSel ? 'bg-tenant-primary-10 border-tenant-primary text-slate-900 font-bold' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {col}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Size picker filter toggles */}
                <div className="space-y-1.5 font-sans">
                  <span className="text-[11px] text-slate-950 font-extrabold uppercase block">Filtrar por Tamanho</span>
                  <div className="flex gap-1.5">
                    {allSizes.map((sz) => {
                      const isSel = selectedSizeFilter === sz;
                      return (
                        <button
                          key={sz}
                          onClick={() => setSelectedSizeFilter(isSel ? null : sz)}
                          className={`w-9 h-9 rounded-lg text-[11px] border cursor-pointer transition-all ${
                            isSel 
                              ? 'bg-tenant-primary border-tenant-primary text-white font-black scale-105 shadow-md' 
                              : 'border-slate-450 bg-slate-50 text-slate-950 font-black hover:border-slate-600 hover:bg-slate-100 shadow-xs'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color list circles list filters */}
                <div className="space-y-1 font-sans">
                  <span className="text-[10px] text-slate-700 font-bold uppercase block">Coleta de Tons e Cores</span>
                  <div className="flex flex-wrap gap-1.5">
                    {allColors.slice(0, 6).map((clr) => {
                      const isSel = selectedColorFilter === clr;
                      return (
                        <button
                          key={clr}
                          onClick={() => setSelectedColorFilter(isSel ? null : clr)}
                          className={`px-2 py-1 rounded-md text-[9px] border cursor-pointer font-semibold ${
                            isSel ? 'bg-slate-900 border-slate-900 text-white shadow-xs' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {clr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Reset buttons and Submit drawer overlay */}
              <div className="pt-3 border-t border-slate-100 flex gap-2">
                <button
                  onClick={() => {
                    setSelectedSizeFilter(null);
                    setSelectedColorFilter(null);
                    setSelectedCollectionFilter(null);
                    setPriceRangeFilter(500);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border border-slate-200 flex-1 text-center font-bold"
                >
                  Limpar
                </button>
                <button
                  onClick={() => setShowFiltersModal(false)}
                  className="bg-tenant-primary hover:bg-opacity-95 text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer flex-1 text-center transition-all shadow-sm"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Unified drawer overlay sliding panels */}
        <CartDrawer 
          isOpen={showCartDrawer}
          onClose={() => setShowCartDrawer(false)}
          cart={cart}
          activeTenantId={activeTenantId}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onCheckout={handleOnCheckout}
        />

        {/* IN-APP SaaS COCKPIT MULTIPLIER MODAL */}
        {showSaaSConsole && (
          <div className="absolute inset-0 bg-black/70 z-40 flex flex-col justify-end animate-fade-in font-mono text-slate-100">
            <div className="absolute inset-0 block" onClick={() => setShowSaaSConsole(false)} />
            <div className="bg-slate-950 rounded-t-[28px] border-t border-slate-800 relative z-45 max-h-[85%] overflow-hidden flex flex-col animate-slide-in text-left">
              
              {/* Cockpit Overlay Header */}
              <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div>
                    <span className="text-white font-bold text-xs uppercase tracking-wide block">SaaS MATRIZ COCKPIT</span>
                    <span className="text-[8px] text-indigo-300 font-mono block leading-none mt-0.5">Multiplicador & Isolamento Ativo</span>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSaaSConsole(false)}
                  className="p-1 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white hover:text-indigo-300 text-[10.5px] font-bold font-sans flex items-center gap-1 cursor-pointer transition-colors border border-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                  Fechar
                </button>
              </div>

              {/* Dynamic Tech Dashboard Inner Content View */}
              <div className="flex-1 overflow-y-auto">
                <TechDashboard 
                  lastCheckoutState={lastCheckoutParams}
                  checkoutToken={checkoutToken}
                  pixStatus={pixStatus}
                  onSimulateWebhook={handleSimulateWebhook}
                  activeTenant={activeTenant}
                  tenants={tenants}
                  onAddTenant={handleAddTenant}
                  onChangeTenant={(id) => {
                    handleTenantChange(id);
                    setShowSaaSConsole(false); // Close dashboard on store shift for immediate visual response
                  }}
                  products={products}
                  onAddProduct={handleAddProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onUpdateTenant={handleUpdateTenant}
                  onForceSyncAll={handleForceSyncAll}
                />
              </div>
            </div>
          </div>
        )}

        {/* ACCESS RESTRICTION PASSCODE LOCK OVERLAY FOR MATRIZ OWNER */}
        {showSaaSPasswordModal && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-fade-in font-sans">
            <div className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative text-left space-y-4">
              
              {/* Shield secure identity check */}
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-full flex items-center justify-center mx-auto border border-indigo-500/20 animate-pulse">
                  <ShieldCheck className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm tracking-wide text-white uppercase">Acesso Autorizado</h3>
                  <p className="text-[9px] text-indigo-300 font-mono mt-0.5 uppercase tracking-wider">SaaS MATRIZ LOCK SERVICE</p>
                </div>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed text-center font-sans">
                Apenas o Proprietário Administrador tem direitos de faturamento e governança do painel.
              </p>

              {/* Secure lock form password entry */}
              <form onSubmit={handleVerifySaaSPassword} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[9px] text-indigo-300 font-mono uppercase tracking-wider block">CHAVE MASTER:</label>
                  <input 
                    type="password" 
                    placeholder="Senha para liberar painel" 
                    value={saasPassword}
                    onChange={(e) => {
                      setSaaSPassword(e.target.value);
                      if (saasPasswordError) setSaaSPasswordError(false);
                    }}
                    autoFocus
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none transition-all font-mono tracking-widest text-center"
                  />
                  {saasPasswordError && (
                    <span className="text-[9px] text-red-400 font-mono block text-center mt-1 uppercase animate-bounce">
                      ★ Chave Master Incorreta!
                    </span>
                  )}
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSaaSPasswordModal(false);
                      setSaaSPassword('');
                      setSaaSPasswordError(false);
                    }}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl text-[11px] font-semibold font-sans cursor-pointer flex-1 text-center border border-slate-700 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white px-3 py-2 rounded-xl text-[11px] font-bold font-sans cursor-pointer flex-1 text-center transition-all shadow-sm"
                  >
                    Entrar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* INTERACTIVE ADD-TO-CART ACTION DECISION MODAL */}
        {showAddToCartQuestion && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs z-[60] flex items-center justify-center p-6 animate-fade-in font-sans">
            <div className="w-full max-w-xs bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl relative text-left space-y-4 animate-scale-in">
              
              {/* Shopping Bag Icon Badge Header */}
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-tenant-primary-10 text-tenant-primary rounded-full flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6 text-tenant-primary" />
                </div>
                <div>
                  <h3 className="font-display font-medium text-xs tracking-wider uppercase text-slate-900 font-bold">Item Adicionado!</h3>
                  <p className="text-[9px] text-slate-400 font-mono mt-0.5 uppercase tracking-wider">M-Commerce Sacola</p>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed text-center font-sans">
                Seu produto foi adicionado com sucesso. O que você deseja fazer agora?
              </p>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddToCartQuestion(false);
                    setSelectedProduct(null); // Close active product drawer
                    setShowCartDrawer(true);  // Open cart sheet to immediately complete
                  }}
                  className="w-full bg-tenant-primary hover:bg-opacity-90 active:scale-[0.99] text-white py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-sm"
                >
                  Fechar pedido
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddToCartQuestion(false); // Simply dismiss so user can browse more items
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200 active:scale-[0.99] text-slate-700 py-2.5 rounded-xl text-[11px] font-semibold uppercase tracking-wider text-center cursor-pointer border border-slate-200 transition-all"
                >
                  Comprar mais um pouquinho
                </button>
              </div>
            </div>
          </div>
        )}

        {/* INTERACTIVE STORE QR CODE & SHARE MODAL */}
        {showStoreQrModal && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs z-[60] flex items-center justify-center p-6 animate-fade-in font-sans">
            <div className="w-full max-w-xs bg-white border border-slate-150 rounded-3xl p-5 shadow-2xl relative text-left animate-scale-in">
              {/* Close Button */}
              <button 
                onClick={() => {
                  setShowStoreQrModal(false);
                  setCopiedStoreLink(false);
                }}
                className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-black cursor-pointer transition-colors"
                type="button"
              >
                <X className="w-4 h-4" />
              </button>
              
              {(() => {
                const getShareableUrl = () => {
                  try {
                    let urlStr = window.location.href;
                    // Auto-replace development subdomain with public pre-prod subdomain so it is publicly accessible
                    if (urlStr.includes('-dev-')) {
                      urlStr = urlStr.replace('-dev-', '-pre-');
                    }
                    // Fallback for localhost and direct dev proxies
                    if (urlStr.includes('localhost') || urlStr.includes('127.0.0.1') || urlStr.includes(':3000')) {
                      return 'https://ais-pre-fowstgnyib4hm2td3va3vr-540875145833.us-east1.run.app';
                    }
                    const urlObj = new URL(urlStr);
                    // Remove sandbox parameters that would block external browsers
                    urlObj.search = '';
                    urlObj.hash = '';
                    return urlObj.toString();
                  } catch (e) {
                    return 'https://ais-pre-fowstgnyib4hm2td3va3vr-540875145833.us-east1.run.app';
                  }
                };

                const cleanShareUrl = getShareableUrl();
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(cleanShareUrl)}&color=000000&bgcolor=ffffff`;

                return (
                  <>
                    <div className="text-center space-y-2 mt-2">
                      <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                        <QrCode className="w-6 h-6 text-amber-500 animate-pulse" />
                      </div>
                      <div>
                        <h3 className="font-display font-black text-xs uppercase tracking-wider text-slate-900 leading-tight">
                          Compartilhar {activeTenant.name}
                        </h3>
                        <p className="text-[9px] text-amber-600 font-bold uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded-full inline-block mt-1">
                          Link Público Oficial
                        </p>
                      </div>
                    </div>

                    {/* Polished Visual Matrix representing the actual Application's Live URL encoded QR */}
                    <div className="my-4 p-4 bg-white border-2 border-slate-900 rounded-2xl flex flex-col items-center justify-center relative shadow-inner overflow-hidden">
                      <div className="relative bg-white p-1 rounded-lg">
                        <img 
                          src={qrUrl} 
                          alt="QR Code Oficial da Loja"
                          className="w-36 h-36 object-contain"
                          referrerPolicy="no-referrer"
                        />
                        {/* Interactive visual scanner highlight bar */}
                        <div className="absolute inset-x-0 h-0.5 bg-amber-400 opacity-60 animate-bounce top-0 pointer-events-none" />
                      </div>

                      {/* Simulated scan boundary borders */}
                      <div className="absolute inset-0 border-[6px] border-amber-400/10 pointer-events-none rounded-2xl" />
                      
                      <p className="text-[9px] font-bold text-slate-800 font-mono mt-3 tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                        PONTEIRO DE ESCANEAMENTO ATIVO
                      </p>
                      <p className="text-[7.5px] text-slate-500 font-semibold font-mono mt-2 text-center break-all w-full select-all" title={cleanShareUrl}>
                        {cleanShareUrl}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (navigator.share) {
                            try {
                              await navigator.share({
                                title: activeTenant.name,
                                text: `Conheça a loja ${activeTenant.name}, repleta de novidades e promoções incríveis! Acesse pelo link:`,
                                url: cleanShareUrl,
                              });
                            } catch (err) {
                              navigator.clipboard.writeText(cleanShareUrl);
                              setCopiedStoreLink(true);
                              setTimeout(() => setCopiedStoreLink(false), 2000);
                            }
                          } else {
                            navigator.clipboard.writeText(cleanShareUrl);
                            setCopiedStoreLink(true);
                            setTimeout(() => setCopiedStoreLink(false), 2000);
                          }
                        }}
                        className="w-full bg-slate-900 hover:bg-black active:scale-[0.99] text-white py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-md flex items-center justify-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5 text-amber-300" />
                        {copiedStoreLink ? 'Link Copiado!' : 'Compartilhar Link'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowStoreQrModal(false);
                          setCopiedStoreLink(false);
                        }}
                        className="w-full bg-slate-100 hover:bg-slate-200 active:scale-[0.99] text-slate-750 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wide text-center cursor-pointer border border-slate-250 transition-colors"
                      >
                        Fechar
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
