'use client';

import { useState } from 'react';
import { Category, ScrapedProduct } from '@/types';
import { Plus, Loader2, Link2, Check, X, AlertCircle } from 'lucide-react';

interface AddLinkFormProps {
  categories: Category[];
  onProductAdded: () => void;
  onCreateCategory: (name: string) => Promise<Category>;
}

export function AddLinkForm({
  categories,
  onProductAdded,
  onCreateCategory,
}: AddLinkFormProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<ScrapedProduct & { priceBRL: number } | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);

  const handleScrape = async () => {
    if (!url.trim()) {
      setError('Cole um link do produto');
      return;
    }

    setIsLoading(true);
    setError('');
    setPreview(null);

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
          <h4 className="font-medium text-gray-300 mb-3">Preview do Produto</h4>

          <div className="flex flex-col sm:flex-row gap-4">
            {/* Image */}
            <div className="w-full sm:w-32 h-32 flex-shrink-0 bg-[#2a2a2a] rounded-lg overflow-hidden">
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

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-200 line-clamp-2 mb-2">
                {preview.title}
              </p>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-lg font-bold text-green-500">
                  R${preview.priceBRL.toFixed(2)}
                </span>
                <span className="text-sm text-gray-500">
                  {formatPrice(preview.priceOriginal, preview.currencyOriginal)}
                </span>
              </div>
              <p className="text-sm text-gray-400">
                {preview.storeName} • {preview.salesCount} vendas
              </p>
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
