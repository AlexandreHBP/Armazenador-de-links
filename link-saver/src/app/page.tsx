'use client';

import { useState, useEffect, useCallback } from 'react';
import { Product, Category } from '@/types';
import { Sidebar } from '@/components/Sidebar';
import { ProductCard } from '@/components/ProductCard';
import { ProductModal } from '@/components/ProductModal';
import { AddLinkForm } from '@/components/AddLinkForm';
import { SearchFilters } from '@/components/SearchFilters';
import { exportToExcel, exportToPDF } from '@/lib/export';
import { Package, Loader2 } from 'lucide-react';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch('/api/categories');
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setCategories(data);
      } else {
        console.error('Error fetching categories:', data?.error || 'Invalid response');
        setCategories([]);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    }
  }, []);

  // Fetch products with filters
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (selectedCategory) params.set('categoryId', selectedCategory);
      if (platformFilter) params.set('platform', platformFilter);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);

      const response = await fetch(`/api/products?${params.toString()}`);
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedCategory, platformFilter, minPrice, maxPrice]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Category handlers
  const handleCreateCategory = async (name: string, color?: string): Promise<Category> => {
    const response = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, color }),
    });
    const newCategory = await response.json();
    await fetchCategories();
    return newCategory;
  };

  const handleUpdateCategory = async (id: string, name: string, color?: string) => {
    await fetch(`/api/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, color }),
    });
    await fetchCategories();
  };

  const handleDeleteCategory = async (id: string) => {
    await fetch(`/api/categories/${id}`, { method: 'DELETE' });
    await fetchCategories();
    await fetchProducts();
  };

  // Product handlers
  const handleProductClick = (product: Product) => {
    setSelectedProduct(product);
    setIsModalOpen(true);
  };

  const handleProductUpdate = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setSelectedProduct(updated);
  };

  const handleProductDelete = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  // Filter handlers
  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleFilterPlatform = (platform: string) => {
    setPlatformFilter(platform);
  };

  const handleFilterPrice = (min: string, max: string) => {
    setMinPrice(min);
    setMaxPrice(max);
  };

  // Export handlers
  const handleExportExcel = () => {
    exportToExcel(products, `produtos-${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    exportToPDF(products, `produtos-${new Date().toISOString().split('T')[0]}`);
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f]">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed lg:static inset-y-0 left-0 z-50 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-200 ease-in-out`}>
        <Sidebar
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(id) => {
            setSelectedCategory(id);
            setSidebarOpen(false);
          }}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
        />
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 lg:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 lg:mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-xl lg:text-2xl font-bold text-white flex items-center gap-2">
              <Package className="text-blue-500" />
              Link Saver
            </h1>
          </div>
          <span className="text-sm text-gray-400">
            {products.length} produto{products.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Add Link Form */}
        <AddLinkForm
          categories={categories}
          onProductAdded={fetchProducts}
          onCreateCategory={handleCreateCategory}
        />

        {/* Search and Filters */}
        <SearchFilters
          onSearch={handleSearch}
          onFilterPlatform={handleFilterPlatform}
          onFilterPrice={handleFilterPrice}
          onExportExcel={handleExportExcel}
          onExportPDF={handleExportPDF}
          selectedPlatform={platformFilter}
        />

        {/* Products Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-blue-500" size={32} />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <Package size={48} className="mb-4" />
            <p>Nenhum produto encontrado</p>
            <p className="text-sm">Cole um link acima para começar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={handleProductClick}
              />
            ))}
          </div>
        )}
      </main>

      {/* Product Modal */}
      <ProductModal
        product={selectedProduct}
        categories={categories}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdate={handleProductUpdate}
        onDelete={handleProductDelete}
      />
    </div>
  );
}
