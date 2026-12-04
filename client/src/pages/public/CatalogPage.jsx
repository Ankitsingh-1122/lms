import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search } from 'lucide-react';
import api from '../../services/api';
import { CourseCard } from '../../components/courses/CourseCard';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { BlurFade } from '../../components/magicui/BlurFade';
import { DotPattern } from '../../components/magicui/DotPattern';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [level, setLevel] = useState('All');
  const [price, setPrice] = useState('all');
  const [minRating, setMinRating] = useState('');
  const [duration, setDuration] = useState('');
  const [sort, setSort] = useState('catalog');
  const [page, setPage] = useState(1);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/courses/categories')).data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['catalog', { search, category, level, price, minRating, duration, sort, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        sort,
      });
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      if (level !== 'All') params.set('level', level);
      if (price !== 'all') params.set('price', price);
      if (minRating) params.set('minRating', minRating);
      if (duration) params.set('duration', duration);
      return (await api.get(`/courses?${params.toString()}`)).data;
    },
  });

  const courses = data?.courses || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };
  const categories = ['All', ...(catData?.categories?.map((c) => c.name) || [])];

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setPrice('all');
    setMinRating('');
    setDuration('');
    setSort('catalog');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <DotPattern className="opacity-30 lab-bg" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 relative z-10">
        <BlurFade>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">Course Catalog</h1>
              <p className="text-sm text-muted-foreground mt-1">
                {pagination.total} published courses available across engineering, AI, design, and cloud
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by keyword or tag..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-card border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-10 px-3 rounded-xl text-sm bg-card border border-border"
              >
                <option value="catalog">Course Track Order</option>
                <option value="popular">Most Popular</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </BlurFade>

        {/* Filters bar */}
        <div className="p-4 rounded-2xl border border-border bg-card/85 backdrop-blur-md mb-8 flex flex-wrap items-center gap-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mr-1">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </span>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg text-xs bg-muted/60 border border-border"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>

          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg text-xs bg-muted/60 border border-border"
          >
            <option value="All">Difficulty: All</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg text-xs bg-muted/60 border border-border"
          >
            <option value="all">Price: All</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Only</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg text-xs bg-muted/60 border border-border"
          >
            <option value="">Rating: Any</option>
            <option value="4.5">4.5★ &amp; up</option>
            <option value="4.0">4.0★ &amp; up</option>
          </select>

          <select
            value={duration}
            onChange={(e) => {
              setDuration(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg text-xs bg-muted/60 border border-border"
          >
            <option value="">Duration: Any</option>
            <option value="short">Under 1 hour</option>
            <option value="medium">1 – 3 hours</option>
            <option value="long">3+ hours</option>
          </select>

          <Button variant="ghost" size="sm" onClick={resetFilters} className="ml-auto">
            Reset
          </Button>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-5 max-w-4xl mx-auto">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-44 w-full" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            title="No matching courses found"
            description="Try broadening your search keywords or clearing filters."
            action={<Button onClick={resetFilters}>Clear All Filters</Button>}
          />
        ) : (
          <>
            <div className="flex flex-col gap-5 max-w-4xl mx-auto">
              {courses.map((course, idx) => (
                <BlurFade key={course._id} delay={idx * 0.03}>
                  <CourseCard course={course} vertical />
                </BlurFade>
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground px-3">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
