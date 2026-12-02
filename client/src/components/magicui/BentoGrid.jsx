import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export function BentoGrid({ children, className, ...props }) {
  return (
    <div className={cn('grid w-full auto-rows-[20rem] grid-cols-1 md:grid-cols-3 gap-4', className)} {...props}>
      {children}
    </div>
  );
}

export function BentoCard({ name, className, background, Icon, description, href, cta, ...props }) {
  return (
    <div
      className={cn(
        'group relative col-span-1 flex flex-col justify-between overflow-hidden rounded-2xl',
        'bg-card [box-shadow:0_0_0_1px_rgba(0,0,0,.04),0_2px_4px_rgba(0,0,0,.04),0_12px_24px_rgba(0,0,0,.04)]',
        'dark:bg-card transform-gpu dark:[box-shadow:0_-20px_80px_-20px_#ffffff14_inset] dark:border dark:border-white/10',
        className
      )}
      {...props}
    >
      <div className="pointer-events-none">{background}</div>
      <div className="relative z-10 p-6 mt-auto">
        <div className="pointer-events-none flex transform-gpu flex-col gap-1.5 transition-all duration-300 lg:group-hover:-translate-y-8">
          <Icon className="h-9 w-9 origin-left transform-gpu text-indigo-500 transition-all duration-300 ease-in-out group-hover:scale-85" />
          <h3 className="text-lg font-semibold text-foreground">{name}</h3>
          <p className="max-w-lg text-xs sm:text-sm text-muted-foreground">{description}</p>
        </div>

        <div className="mt-3 flex items-center lg:hidden">
          <Link to={href} className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-500 hover:underline">
            {cta} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 hidden w-full translate-y-10 transform-gpu flex-row items-center p-6 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 lg:flex z-20">
        <Link to={href} className="pointer-events-auto inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:underline">
          {cta} <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="pointer-events-none absolute inset-0 transform-gpu transition-all duration-300 group-hover:bg-black/[0.02] dark:group-hover:bg-white/[0.02]" />
    </div>
  );
}
