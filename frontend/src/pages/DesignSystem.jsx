import React, { useState } from 'react';
import {
  BookOpen,
  Compass,
  MapPin,
  Palette,
  Sparkles,
  Type,
  Users,
  Wallet,
} from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import BottomSheet from '@/components/ui/BottomSheet';
import EmptyState from '@/components/ui/EmptyState';
import FilterChip from '@/components/ui/FilterChip';
import PointsChip from '@/components/ui/PointsChip';
import PriceTag from '@/components/ui/PriceTag';
import RatingStars from '@/components/ui/RatingStars';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Skeleton from '@/components/ui/Skeleton';
import StatCard from '@/components/ui/StatCard';

const SWATCHES = [
  { label: 'Primary / Marigold', token: '--primary', className: 'bg-primary' },
  { label: 'Background / Paper', token: '--background', className: 'bg-background' },
  { label: 'Card', token: '--card', className: 'bg-card' },
  { label: 'Secondary', token: '--secondary', className: 'bg-secondary' },
  { label: 'Accent', token: '--accent', className: 'bg-accent' },
  { label: 'Muted', token: '--muted', className: 'bg-muted' },
  { label: 'Success / Forest', token: '--success', className: 'bg-success' },
  { label: 'Warning', token: '--warning', className: 'bg-warning' },
  { label: 'Info', token: '--info', className: 'bg-info' },
  { label: 'Destructive', token: '--destructive', className: 'bg-destructive' },
  { label: 'Landing accent', token: '--landing-accent', className: 'bg-landing-accent' },
  { label: 'Landing ink', token: '--landing-ink', className: 'bg-landing-ink' },
];

const SECTION_ICONS = {
  palette: Palette,
  typography: Type,
};

const SectionTitle = ({ icon, title, description }) => {
  const Icon = SECTION_ICONS[icon] || Sparkles;
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </div>
  );
};

const DesignSystem = () => {
  const [filter, setFilter] = useState('All');
  const [segment, setSegment] = useState('all');
  const [rating, setRating] = useState(4);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filters = ['All', 'Online', 'Nearby', 'Top rated'];

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Foundations"
        title="Design system"
        subtitle="Warm Bharat Editorial + Native App primitives. Cream paper, ink, marigold, forest green — tactile cards, rounded pills and calm motion."
        actions={<PointsChip points={248} />}
      />

      <section>
        <SectionTitle
          icon="palette"
          title="Color tokens"
          description="Semantic CSS variables drive both light and dark mode. Prefer these over hard-coded colors."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SWATCHES.map((swatch) => (
            <div
              key={swatch.token}
              className="card-paper overflow-hidden rounded-2xl p-2"
            >
              <div
                className={`h-16 w-full rounded-xl border border-border/60 ${swatch.className}`}
              />
              <p className="mt-2 px-1 text-sm font-semibold text-foreground">{swatch.label}</p>
              <p className="px-1 font-mono text-[11px] text-muted-foreground">{swatch.token}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle
          icon="typography"
          title="Typography & surfaces"
          description="Fraunces for display headings, Plus Jakarta Sans for body and UI."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-paper rounded-3xl p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Eyebrow</p>
            <h3 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-foreground">
              Learn locally. Teach proudly.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Body copy uses Plus Jakarta Sans for clean, friendly reading at every size. Use
              warm borders, generous radii and paper shadows for tactile surfaces.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Marigold
              </span>
              <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">
                Forest green
              </span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                Accent
              </span>
            </div>
          </div>
          <div className="app-gradient rounded-3xl border border-border p-6 shadow-paper">
            <p className="font-display text-xl font-semibold text-foreground">App gradient</p>
            <p className="mt-2 text-sm text-muted-foreground">
              A soft warm wash for empty states, heroes and auth panels.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-border bg-card/80 p-4 backdrop-blur">
                <p className="text-xs text-muted-foreground">Paper shadow</p>
                <p className="mt-1 font-display text-lg font-semibold text-foreground">card-paper</p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-accent p-4">
                <p className="text-xs text-muted-foreground">Tactile highlight</p>
                <p className="mt-1 font-display text-lg font-semibold text-accent-foreground">
                  soft accent
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Buttons"
          description="Every variant and size in the shared Button primitive, including disabled and icon-only states."
        />
        <Card className="rounded-3xl">
          <CardContent className="space-y-6 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="link">Link button</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="default">Default</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" aria-label="Sparkle action">
                <Sparkles className="h-4 w-4" />
              </Button>
              <Button disabled>Disabled</Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <SectionTitle
          title="Form controls"
          description="Inputs, labels, chips, segmented controls and rating stars."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="font-display text-xl">Fields</CardTitle>
              <CardDescription>Labeled inputs with warm focus rings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ds-name">Your name</Label>
                <Input id="ds-name" placeholder="e.g. Ananya Sharma" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-bio">Short bio</Label>
                <Textarea id="ds-bio" rows={3} placeholder="Tell Shishyas what you love to teach..." />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="font-display text-xl">Selection</CardTitle>
              <CardDescription>Filter chips, segmented control and stars.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {filters.map((item) => (
                  <FilterChip
                    key={item}
                    active={filter === item}
                    onClick={() => setFilter(item)}
                    icon={item === 'Nearby' ? MapPin : item === 'Top rated' ? Sparkles : undefined}
                  >
                    {item}
                  </FilterChip>
                ))}
              </div>

              <SegmentedControl
                value={segment}
                onChange={setSegment}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'online', label: 'Online', icon: Compass },
                  { value: 'nearby', label: 'Nearby', icon: MapPin },
                ]}
              />

              <div className="flex items-center gap-3">
                <RatingStars value={rating} onChange={setRating} />
                <span className="text-sm text-muted-foreground">{rating}.0 / 5</span>
                <RatingStars value={4} readOnly size={18} />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Cards, stats & money"
          description="Tactile cards, stat tiles, price tags and points chips."
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Active Shishyas"
            value="1,284"
            hint="+12% this month"
            icon={Users}
            tone="accent"
          />
          <StatCard
            label="Sessions completed"
            value="492"
            hint="Across 38 local Gurus"
            icon={BookOpen}
            tone="success"
          />
          <StatCard
            label="Points balance"
            value="248"
            hint="NRS 248 equivalent"
            icon={Wallet}
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="rounded-3xl">
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-11 w-11 border border-border">
                    <AvatarFallback className="bg-primary/10 font-semibold text-primary">
                      AS
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">Ananya Sharma</CardTitle>
                    <CardDescription>Guru · Kathak &amp; Hindustani vocals</CardDescription>
                  </div>
                </div>
                <RatingStars value={5} readOnly size={16} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <PriceTag amount={650} suffix="session" size="md" />
              <div className="flex items-center gap-2">
                <PointsChip points={248} />
                <PointsChip points={248} onClick={() => undefined} className="px-3 text-xs" />
              </div>
            </CardContent>
          </Card>

          <div className="card-paper rounded-3xl p-6">
            <p className="text-sm font-semibold text-foreground">How points work</p>
            <p className="mt-1 text-sm text-muted-foreground">
              NRS 100 = 100 points. Live calls cost 10 points/minute.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline">
                Top up wallet
              </Button>
              <Button size="sm" variant="secondary">
                View plans
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Loading, empty & overlays"
          description="Skeletons for async loading, EmptyState for zero-data, BottomSheet for mobile-native overlays."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="rounded-3xl">
            <CardContent className="space-y-3 p-5">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl border border-border/70 p-3">
                  <Skeleton className="h-12 w-12 shrink-0 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3 rounded-full" />
                    <Skeleton className="h-3 w-1/2 rounded-full" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <EmptyState
              icon={BookOpen}
              title="No sessions yet"
              description="Once you book your first session with a local Guru, it will appear here."
              action={<Button size="sm">Explore skills</Button>}
            />
          </Card>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => setSheetOpen(true)}>
            <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
            Open bottom sheet
          </Button>
          <span className="text-sm text-muted-foreground">
            Slides up on mobile, centers on larger screens.
          </span>
        </div>

        <BottomSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title="Sheet title"
          description="Use bottom sheets for filters, quick actions and confirmations on mobile."
          footer={
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={() => setSheetOpen(false)}>
                Apply
              </Button>
            </div>
          }
        >
          <div className="space-y-3 pb-2">
            <div className="rounded-2xl border border-border bg-secondary/60 p-4">
              <p className="text-sm font-semibold text-foreground">Body content</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sheets include a grab handle, safe-area padding and a keyboard-dismissible close
                button.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <FilterChip active onClick={() => undefined}>
                Chip
              </FilterChip>
              <FilterChip onClick={() => undefined}>Another chip</FilterChip>
            </div>
          </div>
        </BottomSheet>
      </section>
    </div>
  );
};

export default DesignSystem;
