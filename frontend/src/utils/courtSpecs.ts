import { Armchair, Car, Droplets, Lightbulb, LucideIcon, Store, Trophy } from 'lucide-react';

export interface CourtSpecItem {
  label: string;
  Icon: LucideIcon;
}

export const OFFICIAL_COURT_SPECS: CourtSpecItem[] = [
  { label: 'Iluminación LED', Icon: Lightbulb },
  { label: 'Grama sintética profesional', Icon: Trophy },
  { label: 'Parqueadero', Icon: Car },
  { label: 'Zona de hidratación', Icon: Droplets },
  { label: 'Tienda de comestibles', Icon: Store },
  { label: 'Zona de descanso', Icon: Armchair },
];
