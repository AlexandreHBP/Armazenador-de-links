'use client';

import { useState } from 'react';
import { Category, ScrapedProduct } from '@/types';
import { Plus, Loader2, Link2, Check, X, AlertCircle, Edit3 } from 'lucide-react';

interface AddLinkFormProps {
  categories: Category[];
  onProductAdded: () => void;
  onCreateCategory: (name: string) => Promise<Category>;
}

type EditablePreview = ScrapedProduct & { priceBRL: number };

export function AddLinkForm({
  categories,
  onProductAdded,
  onCreateCategory,
}: AddLinkFormProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<EditablePreview | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [needsManualInput, setNeedsManualInput] = useState(false);

  const handleScrape = async () => {
    if (!url.trim()) {
      setError('Cole um link do produto');
      return;
    }

    setIsLoading(true);
    setError('');
    setPreview(null);
    setNeedsManualInput(false);
    setIsEditMode(false);

    try {
      const response = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao extrair dados');
      }

      // Check if scraping got incomplete data (price=0 or salesCount=0 or generic title)
      const hasIncompleteData =
        data.priceOriginal === 0 ||
        data.salesCount === 0 ||
        data.title.includes('Produto não carregado') ||
        data.title.includes('Produto 1688') ||
        data.title.includes('Produto Alibaba') ||
        data.title.includes('Produto Taobao') ||
        data.title.includes('阿里巴巴');

      if (hasIncompleteData) {
        setNeedsManualInput(true);
        setIsEditMode(true);
      }

      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao extrair dados');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!preview) return;

    setIsLoading(true);
    setError('');

    try {
      let finalCategoryId = categoryId;

      // Create new category if needed
      if (showNewCategory && newCategory.trim()) {
        const cat = await onCreateCategory(newCategory.trim());
        finalCategoryId = cat.id;
      }

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...preview,
          categoryId: finalCategoryId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao salvar produto');
      }

      // Reset form
      setUrl('');
      setPreview(null);
      setCategoryId('');
      setNewCategory('');
      setShowNewCategory(false);
      onProductAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setPreview(null);
    setError('');
    setIsEditMode(false);
    setNeedsManualInput(false);
  };

  const updatePreview = (field: keyof EditablePreview, value: string | number) => {
    if (!preview) return;
    setPreview({ ...preview, [field]: value });
  };

  const recalculateBRL = async () => {
    if (!preview || preview.priceOriginal === 0) return;

    try {
      const response = await fetch('/api/exchange');
      const rates = await response.json();
      const rate = preview.currencyOriginal === 'CNY' ? rates.CNY : rates.USD;
      const priceBRL = preview.priceOriginal * rate;
      setPreview({ ...preview, priceBRL });
    } catch {
      // If exchange API fails, use approximate rates
      const rate = preview.currencyOriginal === 'CNY' ? 0.72 : 5.0;
      const priceBRL = preview.priceOriginal * rate;
      setPreview({ ...preview, priceBRL });
    }
  };

  const formatPrice = (price: number, currency: string) => {
    if (currency === 'CNY') return `¥${price.toFixed(2)}`;
    if (currency === 'USD') return `$${price.toFixed(2)}`;
    return `R$${price.toFixed(2)}`;
  };

  return (
    <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4 mb-4 lg:mb-6">
      {/* URL Input */}
      <div className="flex flex-col sm:flex-row gap-2 mb-4">
        <div className="flex-1 relative">
          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
            placeholder="Cole o link do produto (1688, Alibaba ou Taobao)"
            className="w-full pl-10 pr-4 py-3 bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
            disabled={isLoading || !!preview}
          />
        </div>
        {!preview && (
          <button
            onClick={handleScrape}
            disabled={isLoading || !url.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <Plus size={20} />
            )}
            <span className="sm:inline">Adicionar</span>
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-900/30 text-red-400 rounded-lg border border-red-800">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="border border-[#2a2a2a] rounded-lg p-4 bg-[#0f0f0f]">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-300">
              {needsManualInput ? 'Preencha os dados do Produto' : 'Preview do Produto'}
            </h4>
            {!needsManualInput && (
              <button
                onClick={() => setIsEditMode(!isEditMode)}
                className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300"
              >
                <Edit3 size={14} />
                {isEditMode ? 'Concluir edição' : 'Editar'}
              </button>
            )}
          </div>

          {needsManualInput && (
            <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-800 rounded-lg text-yellow-400 text-sm">
              <AlertCircle className="inline mr-2" size={16} />
              Não foi possível extrair todos os dados automaticamente. Por favor, preencha as informações manualmente.
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4">
            {/* Image */}
            <div className="w-full sm:w-32 flex-shrink-0">
              <div className="h-32 bg-[#2a2a2a] rounded-lg overflow-hidden">
                {preview.image ? (
                  <img
                    src={preview.image}
                    alt={preview.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">
                    Sem imagem
                  </div>
                )}
              </div>
              {isEditMode && (
                <input
                  type="url"
                  value={preview.image}
                  onChange={(e) => updatePreview('image', e.target.value)}
                  placeholder="URL da imagem"
                  className="mt-2 w-full p-2 text-sm bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 space-y-3">
              {/* Title */}
              {isEditMode ? (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Título do produto</label>
                  <input
                    type="text"
                    value={preview.title}
                    onChange={(e) => updatePreview('title', e.target.value)}
                    placeholder="Nome do produto"
                    className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                  />
                </div>
              ) : (
                <p className="font-medium text-gray-200 line-clamp-2">
                  {preview.title}
                </p>
              )}

              {/* Price */}
              {isEditMode ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Preço ({preview.currencyOriginal === 'CNY' ? '¥' : '$'})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={preview.priceOriginal}
                      onChange={(e) => updatePreview('priceOriginal', parseFloat(e.target.value) || 0)}
                      onBlur={recalculateBRL}
                      placeholder="0.00"
                      className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Vendas</label>
                    <input
                      type="number"
                      min="0"
                      value={preview.salesCount}
                      onChange={(e) => updatePreview('salesCount', parseInt(e.target.value) || 0)}
                      placeholder="0"
                      className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-green-500">
                    R${preview.priceBRL.toFixed(2)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {formatPrice(preview.priceOriginal, preview.currencyOriginal)}
                  </span>
                </div>
              )}

              {/* Store and Sales */}
              {isEditMode ? (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Nome da loja</label>
                  <input
                    type="text"
                    value={preview.storeName}
                    onChange={(e) => updatePreview('storeName', e.target.value)}
                    placeholder="Nome do vendedor"
                    className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                  />
                </div>
              ) : (
                <p className="text-sm text-gray-400">
                  {preview.storeName} • {preview.salesCount} vendas
                </p>
              )}

              {/* Price in BRL (display only in edit mode) */}
              {isEditMode && preview.priceOriginal > 0 && (
                <div className="text-sm text-gray-400">
                  Convertido: <span className="text-green-500 font-medium">R${preview.priceBRL.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Category Selection */}
          <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Categoria (opcional)
            </label>

            {!showNewCategory ? (
              <div className="flex gap-2">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-1 p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setShowNewCategory(true)}
                  className="px-3 py-2 border border-[#3a3a3a] rounded-md hover:bg-[#2a2a2a] text-gray-400 transition-colors"
                >
                  <Plus size={18} />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Nome da nova categoria"
                  className="flex-1 p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                />
                <button
                  onClick={() => {
                    setShowNewCategory(false);
                    setNewCategory('');
                  }}
                  className="px-3 py-2 border border-[#3a3a3a] rounded-md hover:bg-[#2a2a2a] text-gray-400 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-col sm:flex-row justify-end gap-2">
            <button
              onClick={handleCancel}
              disabled={isLoading}
              className="px-4 py-2 border border-[#3a3a3a] rounded-md hover:bg-[#2a2a2a] text-gray-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <Check size={18} />
              )}
              Salvar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
