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
    <div className="bg-[#1a1a1a] rounded-lg border border-[#2a2a2a] p-4 mb-4 lg:mb-6">
      <div className="flex flex-col lg:flex-row gap-3 lg:gap-4 lg:items-center">
        {/* Search */}
        <div className="flex-1 min-w-0 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Buscar por título, loja ou notas..."
            className="w-full pl-10 pr-4 py-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2 lg:gap-4 items-center">
          {/* Platform Filter */}
          <select
            value={selectedPlatform}
            onChange={(e) => onFilterPlatform(e.target.value)}
            className="flex-1 sm:flex-none px-4 py-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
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
              showFilters ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'border-[#3a3a3a] hover:bg-[#2a2a2a] text-gray-300'
            }`}
          >
            <Filter size={18} />
            <span className="hidden sm:inline">Filtros</span>
          </button>

          {/* Export Menu */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Download size={18} />
              <span className="hidden sm:inline">Exportar</span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-[#1a1a1a] rounded-lg shadow-lg border border-[#2a2a2a] z-10">
                <button
                  onClick={() => {
                    onExportExcel();
                    setShowExportMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 hover:bg-[#2a2a2a] text-left text-gray-200"
                >
                  <FileSpreadsheet size={18} className="text-green-500" />
                  Exportar Excel
                </button>
                <button
                  onClick={() => {
                    onExportPDF();
                    setShowExportMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-3 hover:bg-[#2a2a2a] text-left text-gray-200 border-t border-[#2a2a2a]"
                >
                  <FileText size={18} className="text-red-500" />
                  Exportar PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Extended Filters */}
      {showFilters && (
        <div className="mt-4 pt-4 border-t border-[#2a2a2a]">
          <div className="flex flex-wrap gap-4 items-end">
            {/* Price Range */}
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Preço Mín (R$)</label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-24 px-3 py-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
                />
              </div>
              <span className="text-gray-500 mt-5">-</span>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Preço Máx (R$)</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="999"
                  className="w-24 px-3 py-2 bg-[#0f0f0f] border border-[#3a3a3a] rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none"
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
              className="flex items-center gap-2 px-4 py-2 text-gray-400 hover:text-gray-200 transition-colors mt-5"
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
