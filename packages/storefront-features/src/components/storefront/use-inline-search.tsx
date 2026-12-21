'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useShop } from '../../context/shop-context';
import { useStorefrontSearch } from '../../context/search-context';
import { useProductSearch } from '../../hooks/use-product-search';

export function useInlineSearch() {
  const { href } = useShop();
  const router = useRouter();
  const { search, setSearch, submitSearch, clearSearch } = useStorefrontSearch();

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const listboxId = useId();

  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const result = useProductSearch({ active: focused, query: search, limit: 6 });

  const showDropdown = focused && result.trimmed.length > 0;
  const closeDropdown = () => {
    setFocused(false);
    setActiveIndex(-1);
  };

  useEffect(() => {
    setActiveIndex(-1);
  }, [result.trimmed]);

  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeDropdown();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [focused]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showDropdown && activeIndex >= 0 && result.items[activeIndex]) {
      const target = result.items[activeIndex];
      closeDropdown();
      router.push(href(`/products/${target.slug}`));
      return;
    }
    submitSearch(search);
    closeDropdown();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') return closeDropdown();
    if (!showDropdown || result.items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % result.items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? result.items.length - 1 : prev - 1));
    }
  };

  return {
    rootRef,
    inputRef,
    inputId,
    listboxId,
    search,
    setSearch,
    submitSearch,
    clearSearch,
    focused,
    setFocused,
    activeIndex,
    setActiveIndex,
    showDropdown,
    closeDropdown,
    activeOptionId:
      showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined,
    handleSubmit,
    handleKeyDown,
    ...result,
  };
}
