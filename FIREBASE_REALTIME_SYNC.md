# Sincronização Reativa e Instantânea com Firebase (Firestore + Storage)

## 🎯 Contexto e Objetivo
Como Engenheiro de Software Sênior especialista em Firebase e arquiteturas Mobile/Web de altíssimo desempenho, este documento descreve a infraestrutura necessária para assegurar uma sincronização reativa sub-segundo. 

Quando uma nova imagem/mídia é adicionada ou enviada ao **Firebase Storage**, o ecossistema aciona um fluxo contínuo em que o aplicativo cliente reflete essa alteração de modo imediato na interface gráfica sem necessidade de dar *refresh* manual na página, mantendo múltiplos usuários perfeitamente sincronizados.

---

## 🛠️ Arquitetura do Pipeline de Transmissão

A arquitetura para garantir atualização em tempo real de múltiplos usuários concorrentes baseia-se no **padrão de Pub/Sub orientado a eventos**. O fluxo se divide em três estágios fundamentais:

```
[ Upload do Arquivo ] ──────> [ Firebase Storage ]
                                      │
                                (Gera URL Pública de Download)
                                      │
                                      ▼
[ Cliente/Dispositivo ] <─── [ Firestore (onSnapshot) ] <─── [ Salvamento de Metadados ]
```

1. **Escrita/Upar Único (Single Upload Pipeline)**: O cliente original realiza o upload do binário para o bucket de armazenamento de forma encriptada e segura, aguardando a consolidação no storage local.
2. **Registro de Metadados Atomizados**: A URL gerada é integrada com os atributos do item (nome, preço, tamanho, carimbos de data/hora do servidor) e persistida no **Cloud Firestore** imediatamente.
3. **Distribuição Reativa Unidirecional**: O Firestore atua como o Barramento de Sincronia. Todos os dispositivos conectados possuem túneis de escuta bi-direcionais persistidos ativos (através de WebSockets geridos nativamente em segundo plano pela conexão SDK). Assim que o documento é alterado, o servidor do Google despacha o novo estado com latência inferior a 150ms.

---

## 💻 Implementação Técnica (Padrão Moderno Modular - SDK v9+)

### 1. Pipeline de Upload Seguro com Validação e URL Pública
Código otimizado para validar formatos binários de imagens, realizar o upload de forma assíncrona, interceptar falhas temporárias e registrar a referência resultante no Firestore.

```typescript
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import firebaseConfig from './firebase-applet-config.json';

// Inicialização dos módulos do Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

interface UploadProgressCallback {
  (progress: number): void;
}

/**
 * Pipeline otimizado para upload de imagens de forma reativa.
 * Executa validações rigorosas antes de iniciar a transferência de rede.
 */
export async function uploadImageAndRegisterMetadata(
  file: File,
  additionalData: { name: string; price: number; tenantId: string },
  onProgress?: UploadProgressCallback
): Promise<string> {
  // 1. Validação estrita do tipo do arquivo no cliente
  if (!file.type.startsWith('image/')) {
    throw new Error('Formato inválido. Apenas arquivos de imagem são aceitos.');
  }

  // Limite de tamanho prudencial para conexões móveis (ex: 5MB)
  const MAX_SIZE_BYTES = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('A imagem excede o limite máximo permitido de 5 Megabytes.');
  }

  // Sanitização de nome de arquivo para evitar colisões e ID Poisoning
  const fileExtension = file.name.split('.').pop();
  const sanitizedUuid = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const storageFilePath = `tenants/${additionalData.tenantId}/products/${sanitizedUuid}.${fileExtension}`;
  
  const storageReference = ref(storage, storageFilePath);

  return new Promise((resolve, reject) => {
    // 2. Upload utilizando uploadBytesResumable para acompanhar a evolução
    const uploadTask = uploadBytesResumable(storageReference, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        if (onProgress) {
          onProgress(parseFloat(progress.toFixed(1)));
        }
      },
      (error) => {
        // Tratamento detalhado de exceções do Storage
        console.error('[Firebase Storage Upload Error]:', error);
        reject(new Error(`Falha ao subir imagem: ${error.message}`));
      },
      async () => {
        try {
          // 3. Resgate da URL Pública de Download após conclusão do upload
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);

          // 4. Registro atomizado no Firestore para disparar os active listeners
          const productPayload = {
            name: additionalData.name,
            price: additionalData.price,
            images: [downloadUrl],
            tenantId: additionalData.tenantId,
            isActive: true,
            createdAt: serverTimestamp(), // Evita drift do relógio local do cliente
            updatedAt: serverTimestamp()
          };

          const docRef = await addDoc(collection(db, 'products'), productPayload);
          console.log(`[Success] Metadados persistidos no Firestore com ID: ${docRef.id}`);
          
          resolve(downloadUrl);
        } catch (dbError) {
          console.error('[Firestore Metadata Registration Error]:', dbError);
          reject(new Error(`Arquivo carregado, mas falhou ao registrar metadados: ${dbError instanceof Error ? dbError.message : String(dbError)}`));
        }
      }
    );
  });
}
```

---

### 2. Sincronização em Tempo Real (Escuta Ativa no Cliente com onSnapshot)
Abaixo está o hook customizado do React criado sob os padrões de ciclo de vida modernos para registrar e cancelar de forma limpa o escutador do Firestore, impedindo *memory leaks*.

```typescript
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

export interface Product {
  id: string;
  name: string;
  price: number;
  images: string[];
  tenantId: string;
  createdAt?: any;
}

/**
 * Hook customizado para escuta e reatividade de dados em tempo real.
 * Garante unbind de sockets quando o componente sai da árvore virtual do dom.
 */
export function useRealtimeProducts(tenantId: string) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    // Consulta otimizada por Tenant mantendo índice de criação consistente
    const q = query(
      collection(db, 'products'),
      where('tenantId', '==', tenantId),
      orderBy('createdAt', 'desc')
    );

    console.log(`[Firebase Live] Registrando escutor ativo de snapshot para tenant: ${tenantId}`);

    // Registro do listener duradouro utilizando WebSockets mantidos pelo SDK
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const updatedProductsList: Product[] = [];
        
        snapshot.forEach((docSnap) => {
          const rawData = docSnap.data();
          updatedProductsList.push({
            id: docSnap.id,
            name: rawData.name || 'Sem nome',
            price: Number(rawData.price) || 0,
            images: rawData.images || [],
            tenantId: rawData.tenantId || tenantId,
            createdAt: rawData.createdAt
          });
        });

        setProducts(updatedProductsList);
        setLoading(false);
      },
      (err) => {
        console.error(`[Firebase Live Error] Falha de conexão na sincronização de ${tenantId}:`, err);
        setError(err as Error);
        setLoading(false);
      }
    );

    // Cancelamento obrigatório da inscrição ao desmontar o componente
    return () => {
      console.log(`[Firebase Live] Interrompendo escuta ativa para tenant: ${tenantId}`);
      unsubscribe();
    };
  }, [tenantId]);

  return { products, loading, error };
}
```

---

### 3. Otimização de Interface UI (Shimmer Placeholder e Image Error Handlers)
Componente React estilizado com Tailwind CSS utilizando micro-animações de pulsação e tratamento de carregamento progressivo de imagem nativo para assegurar fluidez visual profunda.

```tsx
import React, { useState } from 'react';
import { useRealtimeProducts } from '../hooks/useRealtimeProducts';

interface RealtimeGalleryProps {
  tenantId: string;
}

export const RealtimeGallery: React.FC<RealtimeGalleryProps> = ({ tenantId }) => {
  const { products, loading, error } = useRealtimeProducts(tenantId);

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-sans animate-fade-in" id="gallery-error-banner">
        ⚠️ Ocorreu um erro ao restabelecer sincronização ao vivo: {error.message}
      </div>
    );
  }

  return (
    <div className="w-full" id="gallery-container">
      {/* 1. Shimmer/Loading Placeholders elegantes */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6" id="shimmer-skeletons">
          {[1, 2, 3].map((placeholderId) => (
            <div key={placeholderId} className="border border-slate-800 bg-slate-900/40 rounded-2xl p-4 overflow-hidden" id={`skeleton-${placeholderId}`}>
              <div className="w-full aspect-[4/3] bg-slate-800/80 rounded-xl animate-pulse" />
              <div className="h-4 bg-slate-800/80 rounded-md w-2/3 mt-4 animate-pulse" />
              <div className="h-3 bg-slate-800/80 rounded-md w-1/3 mt-2 animate-pulse" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-800 rounded-2xl" id="empty-gallery">
          <p className="text-slate-500 font-sans text-sm">Nenhum produto cadastrado no catálogo ativo.</p>
        </div>
      ) : (
        // 2. Grade de produtos carregada dinamicamente
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6" id="realtime-grid">
          {products.map((product) => (
            <ProductDisplayCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

// Componente granular de cartao para gerenciar loading interno de imagens individuais
const ProductDisplayCard: React.FC<{ product: Product }> = ({ product }) => {
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const defaultPlaceholder = 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=40';

  return (
    <div 
      className="group relative border border-slate-800/80 bg-slate-900/60 transition-all duration-300 hover:border-indigo-500/30 hover:shadow-2xl rounded-2xl p-4 flex flex-col justify-between"
      id={`card-${product.id}`}
    >
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-950">
        
        {/* Shimmer interno ativo enquanto a imagem renderiza ou decodifica do link completo */}
        {!imgLoaded && !imgError && (
          <div className="absolute inset-0 bg-slate-900 animate-pulse flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          </div>
        )}

        <img
          src={imgError || !product.images[0] ? defaultPlaceholder : product.images[0]}
          alt={product.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            setImgLoaded(true);
            setImgError(true);
          }}
          id={`img-${product.id}`}
        />
      </div>

      <div className="mt-4" id={`info-${product.id}`}>
        <h4 className="text-slate-100 font-sans font-medium text-sm leading-tight group-hover:text-white transition-colors">
          {product.name}
        </h4>
        <div className="flex justify-between items-center mt-2">
          <span className="text-emerald-400 font-mono text-sm font-semibold">
            R$ {product.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-mono px-2 py-0.5 rounded border border-indigo-500/20">
            SYNC ATIVO
          </span>
        </div>
      </div>
    </div>
  );
};
```

---

## 🔒 Regras de Segurança e Controle (firestore.rules & storage.rules)

Padrão impecável de blindagem para garantir que apenas mídias do tipo correto possam ser alteradas, garantindo integridade contra abusos de faturamento.

### Firestore Rules (`firestore.rules`)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Auxiliar estático de validação de IDs
    function isValidId(id) { 
      return id is string && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$'); 
    }

    // Validação estrita de propriedades do catálogo
    function isValidProduct(prod) {
      return prod.name is string && prod.name.size() > 0 && prod.name.size() <= 100
          && prod.price is number && prod.price >= 0
          && prod.images is list && prod.images.size() <= 5
          && prod.tenantId is string && isValidId(prod.tenantId);
    }

    match /products/{productId} {
      allow read: if true; // Qualquer usuário pontual pode carregar catálogo
      
      allow create, update: if request.auth != null 
                            && isValidId(productId)
                            && isValidProduct(request.resource.data);
                            
      allow delete: if request.auth != null;
    }
  }
}
```

### Storage Rules (`storage.rules`)
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /tenants/{tenantId}/products/{imageId} {
      
      // Permite leitura pública das fotos do catálogo para qualquer visitante de sandbox
      allow read: if true;
      
      // Escrita rigidamente validada para imagens leves de alta costura
      allow write: if request.auth != null
                   && request.resource.size < 5 * 1024 * 1024 // 5MB Limit
                   && request.resource.contentType.matches('image/.*'); // Bloqueia executáveis/scripts
    }
  }
}
```

---

## 🚀 Como essa Arquitetura garante Simultaneidade de Múltiplos Usuários?

1. **Protocolo Sem Fio Persistente (WebSockets)**: Ao invés do método tradicional de pooling (que de tempos em tempos consulta servidores gerando atraso e sobrecarga), o SDK do Firebase estabelece um túnel WebSocket bidirecional único mantido de forma nativa por conexões duradouras com o servidor do Cloud Firestore.
2. **Push de Baixa Latência (gRPC ao fundo)**: O pipeline do backend do Google encaminha imediatamente as modificações no banco para o roteador de tópicos na borda física. Isso significa que no instante em que o metadado é registrado, novos commits de rede são criados e assinados de ponta-a-ponta.
3. **Despacho via Notificação a Assinantes (Observer Pattern)**: O Firebase Firestore gerencia as listas de escutadores ativos de forma aglomerada. Quando um novo item atinge as regras de trigger, todos os clientes que satisfazem os critérios de filtro (ex: `tenantId == 'boutique_xyz'`) são atualizados de forma simultânea e atômica.
4. **Resiliência Offline (Cache Local Intermediário)**: O SDK consolida as informações em cache indexado antes mesmo de atingir a rede do servidor. No cliente transmissor, a renderização do catálogo ocorre de forma "otimista" instantaneamente, enquanto para outros visualizadores remotos a imagem surge com tempos de pulsação inferiores a 200 milissegundos.
