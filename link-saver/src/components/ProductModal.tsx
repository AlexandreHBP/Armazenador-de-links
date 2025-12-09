'use client';

import { useState, useEffect } from 'react';
import { Product, Category } from '@/types';
import {
  X,
  ExternalLink,
  Store,
  TrendingUp,
  Tag,
  Trash2,
  Save,
  Edit3,
} from 'lucide-react';

interface ProductModalProps {
  product: Product | null;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (product: Product) => void;
  onDelete: (id: string) => void;
}

export function ProductModal({
  product,
  categories,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
}: ProductModalProps) {
  const [notes, setNotes] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setNotes(product.notes || '');
      setCategoryId(product.categoryId || '');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const formatPrice = (price: number, currency: string) => {
    if (currency === 'CNY') return `¥${price.toFixed(2)}`;
    if (currency === 'USD') return `$${price.toFixed(2)}`;
    return `R$${price.toFixed(2)}`;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: notes || null,
          categoryId: categoryId || null,
        }),
      });

      if (response.ok) {
        const updated = await response.json();
        onUpdate(updated);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onDelete(product.id);
        onClose();
      }
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70">
      <div className="bg-[#1a1a1a] rounded-lg shadow-xl max-w-2xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden border border-[#2a2a2a]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#2a2a2a]">
          <h2 className="text-lg font-semibold text-gray-200">
            Detalhes do Produto
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[#2a2a2a] rounded-full text-gray-400"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(95vh-120px)] sm:max-h-[calc(90vh-120px)]">
          {/* Image */}
          <div className="relative aspect-video bg-[#2a2a2a]">
            {product.image ? (
              <img
                src={product.image}
                alt={product.title}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500">
                Sem imagem
              </div>
            )}
          </div>

          <div className="p-4 space-y-4">
            {/* Title */}
            <h3 className="text-lg sm:text-xl font-semibold text-gray-200">
              {product.title}
            </h3>

            {/* Prices */}
            <div className="flex flex-wrap items-baseline gap-3 p-3 bg-green-900/30 border border-green-800 rounded-lg">
              <span className="text-xl sm:text-2xl font-bold text-green-500">
                R${product.priceBRL.toFixed(2)}
              </span>
              <span className="text-base sm:text-lg text-gray-400">
                {formatPrice(product.priceOriginal, product.currencyOriginal)}
              </span>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="flex items-center gap-2 text-gray-400">
                <Store size={18} />
                <span className="truncate">{product.storeName}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <TrendingUp size={18} />
                <span>{product.salesCount} vendas</span>
              </div>
            </div>

            {/* Category */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Tag size={16} />
                Categoria
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setIsEditing(true);
                }}
                className="w-full p-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-md text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
              >
                <option value="">Sem categoria</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Edit3 size={16} />
                Notas
              </label>
              <textarea
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  setIsEditing(true);
                }}
                placeholder="Adicione suas notas sobre este produto..."
                rows={3}
                className="w-full p-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-md text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none resize-none"
              />
            </div>

            {/* Link */}
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <ExternalLink size={18} />
              Abrir no {product.platform === '1688' ? '1688' : product.platform === 'alibaba' ? 'Alibaba' : 'Taobao'}
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-[#2a2a2a] bg-[#0f0f0f]">
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 text-red-500 hover:bg-red-900/30 rounded-md transition-colors"
          >
            <Trash2 size={18} />
            <span className="hidden sm:inline">Excluir</span>
          </button>

          {isEditing && (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              <Save size={18} />
              {isSaving ? 'Salvando...' : 'Salvar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
