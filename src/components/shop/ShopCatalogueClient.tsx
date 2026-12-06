'use client';

import React, { useMemo, useState } from 'react';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Collection, Product } from '@/types/database';
import { ProductCard } from '@/components/shop/ProductCard';
import { QuickViewModal } from '@/components/shop/QuickViewModal';

interface ShopCatalogueClientProps {
  initialProducts: Product[];
  collections: Collection[];
  categories: Category[];
  initialSearch?: string;
  initialCollection?: string;
}

const PAGE_SIZE = 12;

export function ShopCatalogueClient({
  initialProducts,
  collections,
  categories,
  initialSearch = '',
  initialCollection = '',
}: ShopCatalogueClientProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState(initialSearch);
  const [selectedCollection, setSelectedCollection] = useState(initialCollection);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'popular'>('newest');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Extract unique colour names from available products
  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    initialProducts.forEach((p) => {
      (p.product_variants || []).forEach((v) => {
        if (v.is_active && v.color_name) {
          map.set(v.color_name, v.color_hex);
        }
      });
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minPaise = minPrice ? Number(minPrice) * 100 : null;
    const maxPaise = maxPrice ? Number(maxPrice) * 100 : null;

    const list = initialProducts.filter((p) => {
      if (q) {
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchDesc = (p.description || '').toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchSku) return false;
      }

      if (selectedCollection && p.collection?.slug !== selectedCollection) {
        return false;
      }

      if (selectedCategory && p.category?.slug !== selectedCategory) {
        return false;
      }

      if (selectedColor) {
        const hasColor = (p.product_variants || []).some(
          (v) => v.is_active && v.color_name.toLowerCase() === selectedColor.toLowerCase()
        );
        if (!hasColor) return false;
      }

      const totalStock = (p.inventory || []).reduce((s, i) => s + i.stock_quantity, 0);
      if (inStockOnly && totalStock <= 0) {
        return false;
      }

      const price =
        p.sale_price_paise && p.sale_price_paise > 0
          ? p.sale_price_paise
          : p.regular_price_paise;
      if (minPaise !== null && price < minPaise) return false;
      if (maxPaise !== null && price > maxPaise) return false;

      return true;
    });

    list.sort((a, b) => {
      const priceA =
        a.sale_price_paise && a.sale_price_paise > 0
          ? a.sale_price_paise
          : a.regular_price_paise;
      const priceB =
        b.sale_price_paise && b.sale_price_paise > 0
          ? b.sale_price_paise
          : b.regular_price_paise;

      switch (sortBy) {
        case 'price_asc':
          return priceA - priceB;
        case 'price_desc':
          return priceB - priceA;
        case 'popular':
          return (b.popularity_score || 0) - (a.popularity_score || 0);
        case 'newest':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

    return list;
  }, [
    initialProducts,
    search,
    selectedCollection,
    selectedCategory,
    selectedColor,
    inStockOnly,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const clearFilters = () => {
    setSearch('');
    setSelectedCollection('');
    setSelectedCategory('');
    setSelectedColor('');
    setInStockOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('newest');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      selectedCollection ||
      selectedCategory ||
      selectedColor ||
      inStockOnly ||
      minPrice ||
      maxPrice
  );

  const FiltersPanel = (
    <div className="space-y-6">
      {/* Collection Filter */}
      <div>
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
          Collection
        </h3>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCollection('');
              setPage(1);
            }}
            className={`block w-full text-left font-mono text-xs py-1 transition-colors ${
              selectedCollection === '' ? 'text-acid' : 'text-muted hover:text-white'
            }`}
          >
            All Collections
          </button>
          {collections.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setSelectedCollection(col.slug);
                setPage(1);
              }}
              className={`block w-full text-left font-mono text-xs py-1 transition-colors ${
                selectedCollection === col.slug
                  ? 'text-acid'
                  : 'text-muted hover:text-white'
              }`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div className="border-t border-white/10 pt-5">
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
            Category
          </h3>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('');
                setPage(1);
              }}
              className={`block w-full text-left font-mono text-xs py-1 transition-colors ${
                selectedCategory === '' ? 'text-acid' : 'text-muted hover:text-white'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setPage(1);
                }}
                className={`block w-full text-left font-mono text-xs py-1 transition-colors ${
                  selectedCategory === cat.slug
                    ? 'text-acid'
                    : 'text-muted hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="border-t border-white/10 pt-5">
        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
          Price (INR)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="border border-white/15 bg-[#080808] px-2.5 py-2 font-mono text-xs text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="border border-white/15 bg-[#080808] px-2.5 py-2 font-mono text-xs text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />
        </div>
      </div>

      {/* Colour Filter */}
      {availableColors.length > 0 && (
        <div className="border-t border-white/10 pt-5">
          <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
            Lighting / Colour
          </h3>
          <div className="flex flex-wrap gap-2">
            {availableColors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedColor((prev) => (prev === c.name ? '' : c.name));
                  setPage(1);
                }}
                className={`flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] uppercase ${
                  selectedColor === c.name
                    ? 'border-acid text-acid'
                    : 'border-white/15 text-silver hover:border-white'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 border border-white/30"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Availability */}
      <div className="border-t border-white/10 pt-5">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-[#B6FF00]"
          />
          <span className="font-mono text-xs uppercase tracking-wider text-silver">
            In Stock Only
          </span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full border border-white/20 py-2.5 font-mono text-xs uppercase tracking-widest text-white hover:border-acid hover:text-acid transition-colors"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-8 mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} CATALOGUE
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
          SHOP ALL ARTWORKS
        </h1>
      </div>

      {/* Top Toolbar */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, SKU, or description..."
              className="w-full border border-white/15 bg-[#141414] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((p) => !p)}
            className="inline-flex items-center gap-2 border border-white/20 bg-[#141414] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-white lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="font-mono text-xs text-muted">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'PIECE' : 'PIECES'}
          </span>

          <div className="flex items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort products"
              className="border border-white/15 bg-[#141414] px-3 py-2 font-mono text-xs uppercase text-white focus:border-acid focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popular">Sort: Popularity</option>
            </select>

            <div className="hidden sm:flex border border-white/15 bg-[#141414]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-2 ${viewMode === 'grid' ? 'bg-acid text-black' : 'text-silver'}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-2 ${viewMode === 'list' ? 'bg-acid text-black' : 'text-silver'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="mb-8 border border-white/15 bg-[#141414] p-5 lg:hidden">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-acid">
              Filters
            </span>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
            >
              <X className="h-4 w-4 text-silver" />
            </button>
          </div>
          {FiltersPanel}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 border border-white/10 bg-[#141414] p-5">
            {FiltersPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {paginatedProducts.length === 0 ? (
            <div className="border border-white/10 bg-[#141414] p-12 text-center">
              <p className="font-display text-xl font-bold uppercase text-white">
                No matching artworks found
              </p>
              <p className="mt-2 text-sm text-muted">
                {initialProducts.length === 0
                  ? 'No published artworks are currently live in the store. Check back soon or request a custom piece.'
                  : 'Try adjusting your search or clearing active filters.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 bg-acid px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-black"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-4'
                }
              >
                {paginatedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    layout={viewMode}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-9 w-9 font-mono text-xs border ${
                        p === page
                          ? 'border-acid bg-acid text-black font-bold'
                          : 'border-white/15 bg-[#141414] text-silver hover:border-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
