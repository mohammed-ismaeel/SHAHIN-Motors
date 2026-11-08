import React from 'react';
import { Link } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft, Info, LucideIcon } from 'lucide-react';

export interface ServiceCardProps {
  badge: string;
  title: string;
  description: string;
  notice: string;
  actionText: string;
  actionHref: string;
  icon: LucideIcon;
  locale: string;
}

export function ServiceCard({
  badge,
  title,
  description,
  notice,
  actionText,
  actionHref,
  icon: Icon,
  locale,
}: ServiceCardProps) {
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <Card
      data-testid="service-card"
      className="flex flex-col justify-between border-white/10 bg-obsidian-900/85 hover:border-racing-red/50 transition-all duration-300 shadow-luxury-card backdrop-blur-sm group"
    >
      <div>
        <CardHeader className="p-6 pb-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-12 w-12 rounded-none border border-racing-red/40 bg-racing-red/10 flex items-center justify-center text-racing-red group-hover:bg-racing-red/20 transition-colors">
              <Icon className="h-6 w-6 text-racing-red" />
            </div>
            <Badge
              variant="secondary"
              className="text-[10px] tracking-wider uppercase bg-white/5 border-white/10 text-titanium-muted"
            >
              {badge}
            </Badge>
          </div>

          <CardTitle className="text-xl font-bold tracking-tight text-white group-hover:text-chrome transition-colors">
            {title}
          </CardTitle>
        </CardHeader>

        <CardContent className="px-6 py-2 space-y-4">
          <p className="text-xs sm:text-sm text-titanium-muted leading-relaxed">
            {description}
          </p>

          <div className="p-3 border border-white/5 bg-obsidian-950/60 flex items-start gap-2.5 text-[11px] text-titanium-muted leading-normal">
            <Info className="h-3.5 w-3.5 text-racing-red shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        </CardContent>
      </div>

      <CardFooter className="p-6 pt-4 border-t border-white/5">
        <Link href={actionHref} className="w-full focus:outline-none">
          <Button
            variant="secondary"
            size="sm"
            className="w-full text-xs font-semibold tracking-wider group/btn justify-between"
          >
            <span>{actionText}</span>
            <ArrowIcon className="h-4 w-4 transition-transform group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1 text-racing-red" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
