import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Star, Video, GraduationCap } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import PriceTag from '@/components/ui/PriceTag';

const initials = (name = '') => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'G';

const SkillCard = ({ skill }) => {
  const navigate = useNavigate();
  const image = skill.media?.[0];
  const rating = Number(skill.averageRating) || 0;

  return (
    <Card className="group flex h-full flex-col overflow-hidden rounded-3xl border-border bg-card shadow-paper transition-shadow hover:shadow-lift">
      <Link to={`/booking/${skill._id}`} className="relative block h-40 w-full overflow-hidden bg-accent">
        {image ? (
          <img
            src={image}
            alt={skill.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/25 via-accent to-secondary">
            <GraduationCap className="h-12 w-12 text-primary/70" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur">
          {skill.featured ? 'Featured' : skill.language || 'Skill'}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-foreground/80 px-2.5 py-1 text-[11px] font-semibold text-background">
          {skill.mode === 'Online' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
          {skill.mode}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Link
            to={skill.guru?._id ? `/gurus/${skill.guru._id}` : '/skills'}
            className="shrink-0"
            aria-label={`View ${skill.guru?.name || 'Guru'} profile`}
          >
            <Avatar className="h-10 w-10 border border-border">
              <AvatarImage src={skill.guru?.avatar} alt={skill.guru?.name} />
              <AvatarFallback>{initials(skill.guru?.name)}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="min-w-0 flex-1">
            <Link to={`/booking/${skill._id}`} className="block">
              <h3 className="line-clamp-1 font-display text-lg font-semibold leading-tight tracking-tight">
                {skill.title}
              </h3>
            </Link>
            <Link
              to={skill.guru?._id ? `/gurus/${skill.guru._id}` : '/skills'}
              className="text-xs text-muted-foreground hover:text-primary"
            >
              {skill.guru?.name || 'Guru'}
            </Link>
          </div>
        </div>

        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{skill.description}</p>

        {(skill.tags || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {skill.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Star className="h-3.5 w-3.5 fill-primary text-primary" />
              {rating > 0 ? rating.toFixed(1) : 'New'}
            </span>
            {skill.distanceKm != null && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {skill.distanceKm} km
              </span>
            )}
          </div>
          <PriceTag amount={skill.hourlyRate} suffix="/hr" size="sm" />
        </div>

        <div className="flex gap-2">
          <Button className="flex-1" size="sm" onClick={() => navigate(`/booking/${skill._id}`)}>
            Book session
          </Button>
          {skill.guru?._id && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/gurus/${skill.guru._id}`)}
              aria-label={`View ${skill.guru.name} profile`}
            >
              Guru
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default SkillCard;
