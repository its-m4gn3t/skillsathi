import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight, Compass, GraduationCap, Loader2, MapPin, Plus, Search,
  SlidersHorizontal, Sparkles, X,
} from 'lucide-react';
import { searchSkills, getNearbySkills, getSuggestions } from '@/services/skills';
import useAuthStore from '@/store/authStore';
import SkillCard from '@/components/Skills/SkillCard';
import SkillForm from '@/components/Skills/SkillForm';
import useSkillStore from '@/store/skillStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import FilterChip from '@/components/ui/FilterChip';
import SegmentedControl from '@/components/ui/SegmentedControl';
import BottomSheet from '@/components/ui/BottomSheet';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Best match' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest' },
  { value: 'distance', label: 'Nearest' },
];

const PAGE_SIZE = 12;

const EMPTY_FILTERS = {
  mode: '',
  minPrice: '',
  maxPrice: '',
  minRating: '',
  radiusKm: '',
  sort: 'relevance',
};

const EXPLORE_LINKS = [
  { to: '/explore/free', label: 'Free classes', icon: GraduationCap },
  { to: '/qa', label: 'Tech Q&A', icon: Sparkles },
  { to: '/showcase', label: 'Project showcase', icon: ArrowRight },
];

const SkillSearch = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const isGuru = user?.role === 'Guru';
  const mineMode = searchParams.get('mine') === '1' && isGuru;

  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [items, setItems] = useState([]);
  const [facets, setFacets] = useState({ tags: [], modes: [] });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [skillFormOpen, setSkillFormOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const { mySkills, fetchMySkills, deleteSkill } = useSkillStore();

  const tag = searchParams.get('tag') || '';
  const lat = searchParams.get('lat') || '';
  const lng = searchParams.get('lng') || '';
  const q = searchParams.get('q') || '';
  const nearby = Boolean(lat && lng);

  const activeFilterCount = useMemo(
    () => [filters.mode, filters.minPrice, filters.maxPrice, filters.minRating, filters.radiusKm]
      .filter((value) => value !== '' && value !== null).length,
    [filters]
  );

  const updateParams = useCallback((updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    setSearchTerm(q);
  }, [q]);

  useEffect(() => {
    if (mineMode) {
      fetchMySkills();
      return undefined;
    }
    const timer = setTimeout(() => {
      if (!searchTerm.trim() || searchTerm === q) {
        setSuggestions([]);
        return;
      }
      getSuggestions(searchTerm.trim())
        .then((data) => setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []))
        .catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, q, mineMode, fetchMySkills]);

  const params = useMemo(() => {
    const base = { limit: PAGE_SIZE };
    if (q) base.q = q;
    if (tag) base.tag = tag;
    if (lat && lng) {
      base.lat = lat;
      base.lng = lng;
    }
    if (filters.mode) base.mode = filters.mode;
    if (filters.minPrice !== '') base.minPrice = filters.minPrice;
    if (filters.maxPrice !== '') base.maxPrice = filters.maxPrice;
    if (filters.minRating !== '') base.minRating = filters.minRating;
    if (filters.radiusKm !== '' && nearby) base.radiusKm = filters.radiusKm;
    base.sort = nearby && filters.sort === 'relevance' ? 'distance' : filters.sort;
    return base;
  }, [q, tag, lat, lng, nearby, filters]);

  const load = useCallback(async (targetPage = 1) => {
    if (mineMode) return;
    if (targetPage === 1) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const request = nearby ? getNearbySkills : searchSkills;
      const data = await request({ ...params, page: targetPage });
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setItems((prev) => (targetPage === 1 ? nextItems : [...prev, ...nextItems]));
      setFacets(data?.facets || { tags: [], modes: [] });
      setPage(data?.page || targetPage);
      setTotalPages(data?.totalPages || 1);
      setTotal(data?.total ?? nextItems.length);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load skills. Please try again.');
      if (targetPage === 1) setItems([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [mineMode, nearby, params]);

  useEffect(() => {
    load(1);
  }, [load]);

  const submitSearch = (value = searchTerm) => {
    setShowSuggestions(false);
    updateParams({ q: value.trim() });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        updateParams({
          lat: position.coords.latitude.toFixed(4),
          lng: position.coords.longitude.toFixed(4),
        });
        toast.success('Showing skills near you');
      },
      () => {
        toast.error('Could not get your location. Check browser permissions.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setSearchTerm('');
    updateParams({ tag: '', lat: '', lng: '', q: '' });
  };

  const chips = [
    { key: 'all', label: 'All', active: !q && !tag && !nearby && filters.mode === '' && filters.maxPrice === '' && filters.minPrice === '' && filters.minRating === '', onClick: clearFilters },
    { key: 'online', label: 'Online', active: filters.mode === 'Online', onClick: () => setFilters((f) => ({ ...f, mode: f.mode === 'Online' ? '' : 'Online' })) },
    { key: 'nearby', label: 'Nearby', icon: MapPin, active: nearby, onClick: () => (nearby ? updateParams({ lat: '', lng: '' }) : handleUseMyLocation()) },
    { key: 'top', label: 'Top rated', active: filters.minRating === '4', onClick: () => setFilters((f) => ({ ...f, minRating: f.minRating === '4' ? '' : '4' })) },
    { key: 'under', label: 'Under NRS 500', active: filters.maxPrice === '500', onClick: () => setFilters((f) => ({ ...f, maxPrice: f.maxPrice === '500' ? '' : '500' })) },
  ];

  const activeFilters = useMemo(() => {
    const list = [];
    if (q) list.push({ key: 'q', label: `"${q}"`, onRemove: () => { setSearchTerm(''); updateParams({ q: '' }); } });
    if (tag) list.push({ key: 'tag', label: `#${tag}`, onRemove: () => updateParams({ tag: '' }) });
    if (nearby) list.push({ key: 'nearby', label: 'Near you', onRemove: () => updateParams({ lat: '', lng: '' }) });
    if (filters.mode) list.push({ key: 'mode', label: filters.mode, onRemove: () => setFilters((f) => ({ ...f, mode: '' })) });
    if (filters.minPrice !== '' || filters.maxPrice !== '') {
      const low = filters.minPrice !== '' ? `NRS ${filters.minPrice}` : 'NRS 0';
      const high = filters.maxPrice !== '' ? `NRS ${filters.maxPrice}` : 'Any';
      list.push({ key: 'price', label: `${low} – ${high}/hr`, onRemove: () => setFilters((f) => ({ ...f, minPrice: '', maxPrice: '' })) });
    }
    if (filters.minRating) list.push({ key: 'rating', label: `${filters.minRating}+ stars`, onRemove: () => setFilters((f) => ({ ...f, minRating: '' })) });
    if (filters.radiusKm && nearby) list.push({ key: 'radius', label: `Within ${filters.radiusKm} km`, onRemove: () => setFilters((f) => ({ ...f, radiusKm: '' })) });
    return list;
  }, [q, tag, nearby, filters, updateParams]);

  const handleDeleteSkill = async (skill) => {
    if (!window.confirm(`Delete "${skill.title}"?`)) return;
    await deleteSkill(skill._id);
  };

  const openSkillForm = (skill = null) => {
    setEditingSkill(skill);
    setSkillFormOpen(true);
  };

  const popularTags = Array.isArray(facets.tags) ? facets.tags.slice(0, 8) : [];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {mineMode ? (
        <>
          <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Studio</p>
              <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">My skills</h1>
              <p className="mt-1 text-sm text-muted-foreground">Manage the skills you teach.</p>
            </div>
            <Button onClick={() => openSkillForm()}>
              <Plus className="mr-2 h-4 w-4" /> Add skill
            </Button>
          </header>

          {mySkills.length === 0 ? (
            <Card className="p-0">
              <EmptyState
                icon={Compass}
                title="No skills yet"
                description="Add your first skill so Shishyas can find and book you."
                action={<Button onClick={() => openSkillForm()}>Add skill</Button>}
              />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {mySkills.map((skill) => (
                <Card key={skill._id} className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold">{skill.title}</h3>
                      <p className="text-xs text-muted-foreground">NRS {skill.hourlyRate}/hr · {skill.mode}</p>
                    </div>
                    <Badge variant={skill.status === 'flagged' ? 'destructive' : 'secondary'}>
                      {skill.status === 'flagged' ? 'Flagged' : skill.featured ? 'Featured' : 'Active'}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{skill.description}</p>
                  <div className="mt-auto flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => openSkillForm(skill)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <button type="button" onClick={() => handleDeleteSkill(skill)} className="text-destructive">Delete</button>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-3xl border border-landing-line bg-gradient-to-br from-landing-surface via-landing-bg to-landing-accent-soft p-5 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-landing-accent/15 blur-3xl"
            />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-landing-accent">Explore skills</p>
                <h1 className="mt-1.5 font-display text-3xl font-semibold leading-tight tracking-tight text-landing-ink sm:text-4xl">
                  Find a skill to learn
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-landing-muted sm:text-base">
                  Learn from local Gurus, online or right around the corner. Search by topic, price or distance.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {EXPLORE_LINKS.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="inline-flex items-center gap-1.5 rounded-full border border-landing-line bg-landing-surface px-3 py-1.5 text-xs font-semibold text-landing-ink transition hover:border-landing-accent/50"
                      >
                        <ItemIcon className="h-3.5 w-3.5 text-landing-accent" aria-hidden="true" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
              {isGuru ? (
                <Button onClick={() => openSkillForm()} className="shrink-0 self-start lg:self-auto">
                  <Plus className="mr-2 h-4 w-4" /> Add skill
                </Button>
              ) : null}
            </div>
          </section>

          <div className="sticky top-16 z-20 -mx-4 border-b border-border/70 bg-background/95 px-4 py-2.5 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submitSearch();
              }}
              className="relative flex items-center gap-2 rounded-full border border-landing-line bg-card p-1.5 shadow-paper"
              role="search"
            >
              <Search className="ml-2.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="relative min-w-0 flex-1">
                <Input
                  value={searchTerm}
                  onChange={(event) => {
                    setSearchTerm(event.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  placeholder="Search yoga, guitar, React..."
                  className="h-11 border-0 bg-transparent pl-0 pr-8 shadow-none focus-visible:ring-0"
                  aria-label="Search skills"
                />
                {searchTerm ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchTerm('');
                      updateParams({ q: '' });
                    }}
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
                {showSuggestions && suggestions.length > 0 ? (
                  <ul className="absolute left-0 right-0 top-[calc(100%+0.85rem)] z-30 overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
                    {suggestions.map((suggestion) => (
                      <li key={suggestion}>
                        <button
                          type="button"
                          onMouseDown={() => {
                            setSearchTerm(suggestion);
                            submitSearch(suggestion);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-muted"
                        >
                          <Search className="h-3.5 w-3.5 text-muted-foreground" />
                          {suggestion}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <Button type="submit" className="h-11 shrink-0 rounded-full px-5">Search</Button>
            </form>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {chips.map((chip) => (
                <FilterChip key={chip.key} active={chip.active} onClick={chip.onClick} icon={chip.icon}>
                  {chip.label}
                </FilterChip>
              ))}
              {tag ? (
                <FilterChip active onClick={() => updateParams({ tag: '' })}>
                  #{tag}
                </FilterChip>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-landing-line bg-card px-4 text-xs font-semibold text-foreground shadow-paper transition hover:border-landing-accent/50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>

          {activeFilters.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Active</span>
              {activeFilters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onRemove}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/15"
                  aria-label={`Remove filter ${item.label}`}
                >
                  {item.label}
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={clearFilters} className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                Clear all
              </button>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {loading ? 'Searching...' : (
                <>
                  <strong className="font-semibold text-foreground">{total}</strong> {total === 1 ? 'skill' : 'skills'} found
                  {nearby ? (filters.radiusKm ? ` within ${filters.radiusKm} km` : ' near you') : ''}
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:inline">Sort</span>
              <div className="w-44">
                <Select value={filters.sort} onValueChange={(value) => setFilters((f) => ({ ...f, sort: value }))}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {!loading && popularTags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Popular</span>
              {popularTags.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => updateParams({ tag: tag.toLowerCase() === item.toLowerCase() ? '' : item })}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    tag.toLowerCase() === item.toLowerCase()
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  #{item}
                </button>
              ))}
            </div>
          ) : null}

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="rounded-3xl border border-border bg-card p-4">
                  <Skeleton className="mb-4 h-36 w-full rounded-2xl" />
                  <Skeleton className="mb-2 h-4 w-3/4 rounded-full" />
                  <Skeleton className="mb-4 h-3 w-1/2 rounded-full" />
                  <Skeleton className="h-9 w-full rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <Card className="p-0">
              <EmptyState
                icon={Compass}
                title="Something went wrong"
                description={error}
                action={<Button onClick={() => load(1)}>Try again</Button>}
              />
            </Card>
          ) : items.length === 0 ? (
            <Card className="p-0">
              <EmptyState
                icon={Compass}
                title="No skills found"
                description="Try a different search or clear your filters."
                action={<Button variant="outline" onClick={clearFilters}>Reset filters</Button>}
              />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((skill) => (
                  <SkillCard key={skill._id} skill={skill} />
                ))}
              </div>
              {page < totalPages ? (
                <div className="flex justify-center pt-2">
                  <Button variant="outline" onClick={() => load(page + 1)} disabled={loadingMore}>
                    {loadingMore ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Load more
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </>
      )}

      <BottomSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title="Filters"
        description="Narrow down skills to find your best match."
        footer={(
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={clearFilters}>Reset</Button>
            <Button className="flex-1" onClick={() => setFilterOpen(false)}>Show results</Button>
          </div>
        )}
      >
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Session mode</Label>
            <SegmentedControl
              value={filters.mode || 'all'}
              onChange={(value) => setFilters((f) => ({ ...f, mode: value === 'all' ? '' : value }))}
              options={[
                { value: 'all', label: 'Any' },
                { value: 'Online', label: 'Online' },
                { value: 'Offline', label: 'In person' },
              ]}
              className="w-full"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="minPrice">Min price (NRS/hr)</Label>
              <Input
                id="minPrice"
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={(event) => setFilters((f) => ({ ...f, minPrice: event.target.value }))}
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxPrice">Max price (NRS/hr)</Label>
              <Input
                id="maxPrice"
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={(event) => setFilters((f) => ({ ...f, maxPrice: event.target.value }))}
                placeholder="Any"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Minimum rating</Label>
            <SegmentedControl
              value={filters.minRating || 'any'}
              onChange={(value) => setFilters((f) => ({ ...f, minRating: value === 'any' ? '' : value }))}
              options={[
                { value: 'any', label: 'Any' },
                { value: '3', label: '3+' },
                { value: '4', label: '4+' },
                { value: '4.5', label: '4.5+' },
              ]}
              className="w-full"
            />
          </div>
          {nearby ? (
            <div className="space-y-1.5">
              <Label htmlFor="radius">Distance radius (km)</Label>
              <Input
                id="radius"
                type="number"
                min="1"
                value={filters.radiusKm}
                onChange={(event) => setFilters((f) => ({ ...f, radiusKm: event.target.value }))}
                placeholder="25"
              />
            </div>
          ) : null}
          {facets.tags?.length > 0 ? (
            <div className="space-y-2">
              <Label>Popular tags</Label>
              <div className="flex flex-wrap gap-2">
                {facets.tags.slice(0, 16).map((item) => (
                  <FilterChip
                    key={item}
                    active={tag.toLowerCase() === item.toLowerCase()}
                    onClick={() => updateParams({ tag: tag.toLowerCase() === item.toLowerCase() ? '' : item })}
                  >
                    {item}
                  </FilterChip>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </BottomSheet>

      <BottomSheet
        open={skillFormOpen}
        onOpenChange={(open) => {
          setSkillFormOpen(open);
          if (!open) setEditingSkill(null);
        }}
        title={editingSkill ? 'Edit skill' : 'Add a skill'}
        description="Tell Shishyas what you teach and how you charge."
      >
        <SkillForm
          skillToEdit={editingSkill}
          onSuccess={() => {
            setSkillFormOpen(false);
            setEditingSkill(null);
            fetchMySkills();
            if (!mineMode) load(1);
          }}
        />
      </BottomSheet>
    </div>
  );
};

export default SkillSearch;
