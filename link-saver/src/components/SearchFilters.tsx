'use client';

import { useState } from 'react';
import { Search, Filter, X, Download, FileSpreadsheet, FileText } from 'lucide-react';

interface SearchFiltersProps {
  onSearch: (query: string) => void;
  onFilterPlatform: (platform: string) => void;
  onFilterPrice: (min: string, max: string) => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  selectedPlatform: string;
}

export function SearchFilters({
  onSearch,
  onFilterPlatform,
  onFilterPrice,
  onExportExcel,
  onExportPDF,
  selectedPlatform,
}: SearchFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const handlePriceFilter = () => {
    onFilterPrice(minPrice, maxPrice);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    onSearch('');
    onFilterPlatform('');
    onFilterPrice('', '');
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-wrap gap-4 items-center">
        {/* Search */}
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Buscar por título, loja ou notas..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Platform Filter */}
        <select
          value={selectedPlatform}
          onChange={(e) => onFilterPlatform(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Todas Plataformas</option>
          <option value="1688">1688</option>
          <option value="alibaba">Alibaba</option>
          <option value="taobao">Taobao</option>
        </select>

        {/* Filter Toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${
            showFilters ? 'bg-blue-50 border-blue-300 text-blue-600' : 'border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Filter size={18} />
          Filtros
        </button>

        {/* Export Menu */}
        <div className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download size={18} />
            Exportar
          </button>

          {showExportMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
              <button
                onClick={() => {
                  onExportExcel();
                  setShowExportMenu(false);
                }}
                className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 text-left"
              >
                <FileSpreadsheet size={18} className="text-green-600" />
                Exportar Excel
              </button>
              <button
                onClick={() => {
                  onExportPDF();
                  setShowExportMenu(false);
                }}
                className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 text-left border-t"
              >
                <FileText size={18} className="text-red-600" />
                Exportar PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Extended Filters */}
      {showFilters && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-4 items-end">
            {/* Price Range */}
            <div className="flex items-center gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Preço Mín (R$)</label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <span className="text-gray-400 mt-5">-</span>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Preço Máx (R$)</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="999"
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={handlePriceFilter}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mt-5"
              >
                Aplicar
              </button>
            </div>

            {/* Clear Filters */}
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors mt-5"
            >
              <X size={18} />
              Limpar Filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
