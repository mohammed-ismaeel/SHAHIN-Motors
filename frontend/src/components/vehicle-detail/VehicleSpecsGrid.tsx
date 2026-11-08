'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Vehicle } from '@/lib/api/vehicles';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Gauge,
  Zap,
  Cog,
  Compass,
  Palette,
  Layers,
  Calendar,
  Fuel,
  Activity,
  Sliders,
} from 'lucide-react';

interface VehicleSpecsGridProps {
  vehicle: Vehicle;
  locale: string;
}

export function VehicleSpecsGrid({ vehicle, locale }: VehicleSpecsGridProps) {
  const t = useTranslations('vehicleDetail');
  const catalog = useTranslations('catalog');

  // Format Mileage
  const formattedMileage =
    vehicle.mileage !== undefined && vehicle.mileage !== null
      ? `${new Intl.NumberFormat(locale).format(vehicle.mileage)} ${vehicle.mileageUnit || 'km'}`
      : null;

  // Localized Body Type
  let localizedBodyType: string | null = null;
  if (vehicle.bodyType) {
    try {
      localizedBodyType = catalog(`bodyTypes.${vehicle.bodyType}`);
    } catch {
      localizedBodyType = vehicle.bodyType;
    }
  }

  // Localized Fuel Type / Powertrain
  let localizedFuelType: string | null = null;
  if (vehicle.fuelType) {
    try {
      localizedFuelType = catalog(`fuelTypes.${vehicle.fuelType}`);
    } catch {
      localizedFuelType = vehicle.fuelType;
    }
  }

  // Localized Transmission
  let localizedTransmission: string | null = null;
  if (vehicle.transmission) {
    try {
      localizedTransmission = catalog(`transmissions.${vehicle.transmission}`);
    } catch {
      localizedTransmission = vehicle.transmission.replace(/_/g, ' ');
    }
  }

  // Horsepower string
  const formattedPower = vehicle.powerHp ? `${vehicle.powerHp} HP` : null;

  // Core technical specification items (Strictly real data only, omitting missing fields)
  const specItems: Array<{
    id: string;
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [];

  if (vehicle.year) {
    specItems.push({
      id: 'year',
      label: t('year'),
      value: String(vehicle.year),
      icon: Calendar,
    });
  }

  if (localizedBodyType) {
    specItems.push({
      id: 'bodyType',
      label: t('bodyStyle'),
      value: localizedBodyType,
      icon: Layers,
    });
  }

  if (formattedMileage) {
    specItems.push({
      id: 'mileage',
      label: t('mileage'),
      value: formattedMileage,
      icon: Gauge,
    });
  }

  if (localizedFuelType) {
    specItems.push({
      id: 'fuelType',
      label: t('powertrain'),
      value: localizedFuelType,
      icon: Fuel,
    });
  }

  if (vehicle.engineSize) {
    specItems.push({
      id: 'engineSize',
      label: t('engine'),
      value: vehicle.engineSize,
      icon: Activity,
    });
  }

  if (formattedPower) {
    specItems.push({
      id: 'powerHp',
      label: t('power'),
      value: formattedPower,
      icon: Zap,
    });
  }

  if (localizedTransmission) {
    specItems.push({
      id: 'transmission',
      label: t('transmission'),
      value: localizedTransmission,
      icon: Cog,
    });
  }

  if (vehicle.drivetrain) {
    specItems.push({
      id: 'drivetrain',
      label: t('drivetrain'),
      value: vehicle.drivetrain,
      icon: Compass,
    });
  }

  if (vehicle.exteriorColor) {
    specItems.push({
      id: 'exteriorColor',
      label: t('exteriorColor'),
      value: vehicle.exteriorColor,
      icon: Palette,
    });
  }

  if (vehicle.interiorColor) {
    specItems.push({
      id: 'interiorColor',
      label: t('interiorColor'),
      value: vehicle.interiorColor,
      icon: Palette,
    });
  }

  // Custom technical specifications (JSON), only if present and safely parsed as key-value pairs
  const customSpecs: Array<{ label: string; value: string }> = [];
  if (
    vehicle.specifications &&
    typeof vehicle.specifications === 'object' &&
    !Array.isArray(vehicle.specifications)
  ) {
    for (const [key, val] of Object.entries(vehicle.specifications as Record<string, unknown>)) {
      if (val !== null && val !== undefined && typeof val !== 'object') {
        customSpecs.push({
          label: key,
          value: String(val),
        });
      }
    }
  }

  return (
    <div className="space-y-8" data-testid="vehicle-specs-grid">
      {/* 1. Core Technical Specification Cards */}
      {specItems.length > 0 ? (
        <Card className="border-white/10 bg-obsidian-900/90 shadow-luxury-card backdrop-blur-md">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Sliders className="h-5 w-5 text-racing-red" />
              {t('technicalSpecs')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {specItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    data-testid={`spec-${item.id}`}
                    className="flex flex-col space-y-1 p-3 border border-white/5 bg-obsidian-950/60"
                  >
                    <div className="flex items-center gap-1.5 text-xs text-titanium-muted uppercase tracking-wider font-medium">
                      <Icon className="h-3.5 w-3.5 text-racing-red/80" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-sm sm:text-base font-semibold text-white font-mono break-words">
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 2. Additional Custom Specifications (if present) */}
      {customSpecs.length > 0 ? (
        <Card className="border-white/10 bg-obsidian-900/80 shadow-luxury-card backdrop-blur-md">
          <CardHeader className="border-b border-white/5 pb-4">
            <CardTitle className="text-base font-bold text-white">
              {t('keyDetails')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customSpecs.map((spec, i) => (
                <div
                  key={`custom-spec-${i}`}
                  className="flex justify-between items-center py-2 border-b border-white/5 text-sm"
                >
                  <dt className="text-titanium-muted">{spec.label}</dt>
                  <dd className="font-mono font-medium text-white text-right rtl:text-left">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
