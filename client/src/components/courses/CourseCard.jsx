import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Layers, Star, Users } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { MagicCard } from '../magicui/MagicCard';
import { BorderBeam } from '../magicui/BorderBeam';

export function formatDuration(seconds = 0) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function CourseCard({ course, vertical = false }) {
  const effectivePrice = course.isFree ? 0 : course.discountPrice ?? course.price;

  if (vertical) {
    return (
      <MagicCard
        className="w-full shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 transition-shadow duration-300"
        innerClassName="flex flex-col sm:flex-row"
        gradientFrom={course.isFeatured ? '#6366f1' : '#8b5cf6'}
        gradientTo={course.isFeatured ? '#ec4899' : '#38bdf8'}
      >
        {course.isFeatured && <BorderBeam size={80} duration={8} colorFrom="#6366f1" colorTo="#ec4899" />}
        <Link to={`/courses/${course.slug}`} className="group flex flex-col sm:flex-row w-full">
          <div className="relative sm:w-72 md:w-80 shrink-0 aspect-video overflow-hidden bg-muted">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />
            <div className="absolute top-3 left-3 flex items-center gap-1.5">
              <Badge variant="indigo" className="backdrop-blur-md bg-background/85">
                {course.category}
              </Badge>
              {course.isFree ? (
                <Badge variant="emerald" className="backdrop-blur-md bg-emerald-500/90 text-white border-emerald-400">
                  Free
                </Badge>
              ) : (
                <Badge variant="amber" className="backdrop-blur-md bg-amber-500/90 text-white border-amber-400">
                  Paid • ₹{effectivePrice}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" /> {course.level}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {course.averageRating?.toFixed(1) || '5.0'} ({course.ratingsCount || 0})
                </span>
              </div>

              <h3 className="text-lg font-semibold tracking-tight text-foreground group-hover:text-indigo-500 transition-colors">
                {course.title}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 line-clamp-2">
                {course.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-3 border-t border-border">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <img
                    src={course.instructor?.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${course.instructor?.name || 'Instructor'}`}
                    alt={course.instructor?.name}
                    className="w-6 h-6 rounded-full ring-1 ring-border"
                  />
                  <span className="text-xs text-muted-foreground truncate">{course.instructor?.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {formatDuration(course.totalDuration)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {course.enrolledCount || 0}
                  </span>
                </div>
              </div>

              <div className="text-right">
                {effectivePrice === 0 ? (
                  <span className="text-base font-bold text-emerald-500">Free Enrollment</span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {course.discountPrice && course.discountPrice < course.price && (
                      <span className="text-xs text-muted-foreground line-through">₹{course.price}</span>
                    )}
                    <span className="text-lg font-bold text-foreground">₹{effectivePrice}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Link>
      </MagicCard>
    );
  }

  return (
    <MagicCard
      className="h-full shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 transition-shadow duration-300"
      innerClassName="flex flex-col"
      gradientFrom={course.isFeatured ? '#6366f1' : '#8b5cf6'}
      gradientTo={course.isFeatured ? '#ec4899' : '#38bdf8'}
    >
      {course.isFeatured && <BorderBeam size={80} duration={8} colorFrom="#6366f1" colorTo="#ec4899" />}
      <Link to={`/courses/${course.slug}`} className="group flex flex-col h-full">
        <div className="relative aspect-video overflow-hidden bg-muted">
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <Badge variant="indigo" className="backdrop-blur-md bg-background/85">
              {course.category}
            </Badge>
            {course.isFeatured && (
              <Badge variant="amber" className="backdrop-blur-md bg-amber-500/90 text-white border-amber-400">
                Featured
              </Badge>
            )}
          </div>
        </div>

        <div className="flex-1 p-5 flex flex-col">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> {course.level}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {course.averageRating?.toFixed(1) || '5.0'} ({course.ratingsCount || 0})
            </span>
          </div>

          <h3 className="text-base font-semibold tracking-tight text-foreground group-hover:text-indigo-500 transition-colors line-clamp-2">
            {course.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 flex-1">
            {course.subtitle}
          </p>

          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
            <img
              src={course.instructor?.avatar || `https://api.dicebear.com/9.x/avataaars/svg?seed=${course.instructor?.name || 'Instructor'}`}
              alt={course.instructor?.name}
              className="w-6 h-6 rounded-full ring-1 ring-border"
            />
            <span className="text-xs text-muted-foreground truncate">{course.instructor?.name}</span>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {formatDuration(course.totalDuration)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {course.enrolledCount || 0}
              </span>
            </div>

            <div className="text-right">
              {effectivePrice === 0 ? (
                <span className="text-sm font-bold text-emerald-500">Free</span>
              ) : (
                <div className="flex items-center gap-1.5">
                  {course.discountPrice && course.discountPrice < course.price && (
                    <span className="text-xs text-muted-foreground line-through">₹{course.price}</span>
                  )}
                  <span className="text-base font-bold text-foreground">₹{effectivePrice}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>
    </MagicCard>
  );
}
