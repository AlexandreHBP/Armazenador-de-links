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
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      {/* URL Input */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
            placeholder="Cole o link do produto (1688, Alibaba ou Taobao)"
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading || !!preview}
          />
        </div>
        {!preview && (
          <button
            onClick={handleScrape}
            disabled={isLoading || !url.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <Plus size={20} />
            )}
            Adicionar
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 text-red-600 rounded-lg">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-700 mb-3">Preview do Produto</h4>

          <div className="flex gap-4">
            {/* Image */}
            <div className="w-32 h-32 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
              {preview.image ? (
                <img
                  src={preview.image}
                  alt={preview.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                  Sem imagem
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 line-clamp-2 mb-2">
                {preview.title}
              </p>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-lg font-bold text-green-600">
                  R${preview.priceBRL.toFixed(2)}
                </span>
                <span className="text-sm text-gray-500">
                  {formatPrice(preview.priceOriginal, preview.currencyOriginal)}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                {preview.storeName} • {preview.salesCount} vendas
              </p>
            </div>
          </div>

          {/* Category Selection */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categoria (opcional)
            </label>

            {!showNewCategory ? (
              <div className="flex gap-2">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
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
                  className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={() => {
                    setShowNewCategory(false);
                    setNewCategory('');
                  }}
                  className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  <X size={18} />
                </button>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={handleCancel}
              disabled={isLoading}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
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
