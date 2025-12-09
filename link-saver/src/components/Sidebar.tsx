'use client';

import { useState } from 'react';
import { Category } from '@/types';
import {
  Folder,
  Plus,
  X,
  Edit2,
  Trash2,
  Check,
  FolderOpen,
} from 'lucide-react';

interface SidebarProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  onCreateCategory: (name: string, color?: string) => Promise<Category>;
  onUpdateCategory: (id: string, name: string, color?: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const COLORS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // yellow
  '#EF4444', // red
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#6366F1', // indigo
  '#14B8A6', // teal
];

export function Sidebar({
  categories,
  selectedCategory,
  onSelectCategory,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}: SidebarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await onCreateCategory(name.trim(), color);
    setName('');
    setColor(COLORS[0]);
    setIsAdding(false);
  };

  const handleUpdate = async (id: string) => {
    if (!name.trim()) return;
    await onUpdateCategory(id, name.trim(), color);
    setName('');
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza? Os produtos desta categoria ficarão sem categoria.')) return;
    await onDeleteCategory(id);
    if (selectedCategory === id) {
      onSelectCategory(null);
    }
  };

  const startEditing = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setColor(cat.color || COLORS[0]);
  };

  return (
    <aside className="w-64 bg-[#1a1a1a] border-r border-[#2a2a2a] h-full overflow-y-auto">
      <div className="p-4">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Categorias</h2>

        {/* All Products */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-left transition-colors ${
            selectedCategory === null
              ? 'bg-blue-600/20 text-blue-400'
              : 'hover:bg-[#2a2a2a] text-gray-300'
          }`}
        >
          <Folder size={18} />
          <span>Todos os Produtos</span>
        </button>

        {/* Uncategorized */}
        <button
          onClick={() => onSelectCategory('uncategorized')}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-left transition-colors ${
            selectedCategory === 'uncategorized'
              ? 'bg-blue-600/20 text-blue-400'
              : 'hover:bg-[#2a2a2a] text-gray-300'
          }`}
        >
          <FolderOpen size={18} />
          <span>Sem Categoria</span>
        </button>

        <hr className="my-3 border-[#2a2a2a]" />

        {/* Categories List */}
        <div className="space-y-1">
          {categories.map((cat) => (
            <div key={cat.id}>
              {editingId === cat.id ? (
                <div className="p-2 bg-[#2a2a2a] rounded-md space-y-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                    autoFocus
                  />
                  <div className="flex gap-1 flex-wrap">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setColor(c)}
                        className={`w-6 h-6 rounded-full border-2 ${
                          color === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1 hover:bg-[#3a3a3a] rounded text-gray-400"
                    >
                      <X size={16} />
                    </button>
                    <button
                      onClick={() => handleUpdate(cat.id)}
                      className="p-1 hover:bg-[#3a3a3a] rounded text-green-500"
                    >
                      <Check size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`group flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600/20 text-blue-400'
                      : 'hover:bg-[#2a2a2a] text-gray-300'
                  }`}
                  onClick={() => onSelectCategory(cat.id)}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cat.color || COLORS[0] }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </div>
                  <div className="hidden group-hover:flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(cat);
                      }}
                      className="p-1 hover:bg-[#3a3a3a] rounded text-gray-400"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(cat.id);
                      }}
                      className="p-1 hover:bg-[#3a3a3a] rounded text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add Category Form */}
        {isAdding ? (
          <div className="mt-3 p-2 bg-[#2a2a2a] rounded-md space-y-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome da categoria"
              className="w-full p-2 bg-[#1a1a1a] border border-[#3a3a3a] rounded text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
              autoFocus
            />
            <div className="flex gap-1 flex-wrap">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 ${
                    color === c ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setIsAdding(false);
                  setName('');
                }}
                className="p-1 hover:bg-[#3a3a3a] rounded text-gray-400"
              >
                <X size={16} />
              </button>
              <button
                onClick={handleCreate}
                className="p-1 hover:bg-[#3a3a3a] rounded text-green-500"
              >
                <Check size={16} />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-[#3a3a3a] rounded-md text-gray-500 hover:border-gray-500 hover:text-gray-400 transition-colors"
          >
            <Plus size={16} />
            Nova Categoria
          </button>
        )}
      </div>
    </aside>
  );
}
