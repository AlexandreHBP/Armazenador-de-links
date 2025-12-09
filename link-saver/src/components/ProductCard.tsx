'use client';

import { Product } from '@/types';
import { ExternalLink, Tag, Store, TrendingUp } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

const platformColors = {
  '1688': 'bg-orange-500',
  alibaba: 'bg-amber-600',
  taobao: 'bg-red-500',
};

const platformLabels = {
  '1688': '1688',
  alibaba: 'Alibaba',
  taobao: 'Taobao',
};

export function ProductCard({ product, onClick }: ProductCardProps) {
  const formatPrice = (price: number, currency: string) => {
    if (currency === 'CNY') return `¥${price.toFixed(2)}`;
    if (currency === 'USD') return `$${price.toFixed(2)}`;
    return `R$${price.toFixed(2)}`;
  };

  return (
    <div
      className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-lg transition-shadow border border-gray-200"
      onClick={() => onClick(product)}
    >
      {/* Image */}
      <div className="relative aspect-square bg-gray-100">
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            Sem imagem
          </div>
        )}

        {/* Platform badge */}
        <span
          className={`absolute top-2 left-2 px-2 py-1 text-xs font-medium text-white rounded ${platformColors[product.platform]}`}
        >
          {platformLabels[product.platform]}
        </span>

        {/* Category badge */}
        {product.category && (
          <span
            className="absolute top-2 right-2 px-2 py-1 text-xs font-medium bg-gray-800 text-white rounded flex items-center gap-1"
            style={{ backgroundColor: product.category.color || '#374151' }}
          >
            <Tag size={10} />
            {product.category.name}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3">
        <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2">
          {product.title}
        </h3>

        {/* Prices */}
        <div className="flex items-baseline gap-2 mb-2">
          <span className="text-lg font-bold text-green-600">
            R${product.priceBRL.toFixed(2)}
          </span>
          <span className="text-sm text-gray-500">
            {formatPrice(product.priceOriginal, product.currencyOriginal)}
          </span>
        </div>

        {/* Store and Sales */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1 truncate max-w-[60%]">
            <Store size={12} />
            <span className="truncate">{product.storeName}</span>
          </div>
          {product.salesCount > 0 && (
            <div className="flex items-center gap-1">
              <TrendingUp size={12} />
              <span>{product.salesCount} vendas</span>
            </div>
          )}
        </div>

        {/* Notes indicator */}
        {product.notes && (
          <div className="mt-2 text-xs text-blue-600 truncate">
            {product.notes}
          </div>
        )}
      </div>
    </div>
  );
}
