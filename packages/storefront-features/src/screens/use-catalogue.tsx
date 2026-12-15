'use client';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import type { BrandResponse, CategoryResponse, PublicProductDto } from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { pageSize, type InitialCatalogue } from './catalogue-query';
export function useCatalogue(initial?: InitialCatalogue) {
  const storefront = useStorefront();
  const [products, setProducts] = useState<PublicProductDto[]>(initial?.data.items ?? []);
  const [total, setTotal] = useState(initial?.data.total ?? 0);
  const [categories, setCategories] = useState<CategoryResponse[]>(initial?.categories ?? []);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(Boolean(initial));
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(
    initial?.categories.length === 1 ? initial.categories[0].slug : '',
  );
  const [selectedBrand, setSelectedBrand] = useState('');
  const [page, setPage] = useState(1);
  const seeded = useRef(Boolean(initial));
  const fetchSeqRef = useRef(0);

  const [, startTransition] = useTransition();
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('focus') === 'search') {
        setIsMobileSearchOpen(true);
        setTimeout(() => {
          const input = document.getElementById('catalogue-search') as HTMLInputElement | null;
          input?.focus();
        }, 50);
      }
      const q = params.get('q');
      if (q) {
        setSearch(q);
        setDebouncedSearch(q);
      }
      const cat = params.get('category') || params.get('categorySlug');
      if (cat) setSelectedCategory(cat);
    }
  }, []);

  useEffect(() => {
    const handleToggle = () => {
      setIsMobileSearchOpen((prev) => {
        const next = !prev;
        if (next) {
          setTimeout(() => {
            const input = document.getElementById('catalogue-search') as HTMLInputElement | null;
            input?.focus();
          }, 50);
        }
        return next;
      });
    };
    window.addEventListener('toggle-mobile-search', handleToggle);
    return () => window.removeEventListener('toggle-mobile-search', handleToggle);
  }, []);

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setDebouncedSearch('');
      return;
    }
    const timer = setTimeout(() => setDebouncedSearch(trimmed), 150);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void storefront
      .listBrands()
      .then(setBrands)
      .catch(() => {});
    if (initial) {
      storefront.seedCatalogue(initial.categories, initial.data, {
        limit: pageSize,
        offset: 0,
        categorySlug: selectedCategory || undefined,
      });
      setCategoriesLoaded(true);
      return;
    }
    storefront
      .listCategories()
      .then((cats) => {
        setCategories(cats);
        if (cats.length === 1 && cats[0]) setSelectedCategory((current) => current || cats[0].slug);
      })
      .catch(() => {})
      .finally(() => setCategoriesLoaded(true));
  }, [storefront]);

  const fetchProducts = () => {
    const reqId = ++fetchSeqRef.current;
    const queryTerm = debouncedSearch.trim() || undefined;
    setLoading(true);
    setError(null);
    storefront
      .listProducts({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        q: queryTerm,
        categorySlug: selectedCategory || undefined,
        brandSlug: selectedBrand || undefined,
      })
      .then((res) => {
        if (reqId !== fetchSeqRef.current) return;
        startTransition(() => {
          setProducts(res.items);
          setTotal(res.total);
          setLoading(false);
        });
      })
      .catch((err) => {
        if (reqId !== fetchSeqRef.current) return;
        startTransition(() => {
          setError(err instanceof Error ? err.message : 'Failed to load products');
          setLoading(false);
        });
      });
  };

  useEffect(() => {
    if (!categoriesLoaded) return;
    if (seeded.current) {
      seeded.current = false;
      return;
    }
    fetchProducts();
  }, [storefront, categoriesLoaded, debouncedSearch, selectedCategory, selectedBrand, page]);

  const availableBrands = useMemo(() => {
    if (brands.length > 0) return brands;
    const map = new Map<string, { id: string; name: string; slug: string }>();
    for (const p of products) {
      if (p.brand) {
        map.set(p.brand.slug, p.brand);
      }
    }
    return Array.from(map.values());
  }, [brands, products]);

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    if (categories.length > 1) {
      setSelectedCategory('');
    }
    setSelectedBrand('');
    setPage(1);
  };

  const totalPages = Math.ceil(total / pageSize);
  const singleCategoryMode = categories.length === 1 && Boolean(categories[0]);
  const activeCategory = categories.find((c) => c.slug === selectedCategory);
  const activeBrandName = availableBrands.find((b) => b.slug === selectedBrand)?.name;

  return {
    products,
    total,
    categories,
    loading,
    error,
    search,
    setSearch,
    submitSearch() {
      const query = search.trim();
      if (page === 1 && query === debouncedSearch) fetchProducts();
      else {
        setPage(1);
        setDebouncedSearch(query);
      }
    },
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    page,
    setPage,
    isMobileSearchOpen,
    setIsMobileSearchOpen,
    fetchProducts,
    availableBrands,
    handleResetFilters,
    totalPages,
    singleCategoryMode,
    activeCategory,
    activeBrandName,
  };
}
