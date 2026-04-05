import gardenerImg from '@/assets/services/gardener.jpg';
import electricianImg from '@/assets/services/electrician.jpg';
import carpenterImg from '@/assets/services/carpenter.jpg';
import masonImg from '@/assets/services/mason.jpg';
import plumberImg from '@/assets/services/plumber.jpg';
import cleanerImg from '@/assets/services/cleaner.jpg';
import painterImg from '@/assets/services/painter.jpg';

export type ServiceKey = 'gardener' | 'electrician' | 'carpenter' | 'mason' | 'plumber' | 'house_cleaner' | 'painter';

export interface ServiceInfo {
  key: ServiceKey;
  label: string;
  image: string;
  color: string;
}

export const services: ServiceInfo[] = [
  { key: 'gardener', label: 'Gardener', image: gardenerImg, color: 'bg-green-500' },
  { key: 'electrician', label: 'Electrician', image: electricianImg, color: 'bg-yellow-500' },
  { key: 'carpenter', label: 'Carpenter', image: carpenterImg, color: 'bg-amber-700' },
  { key: 'mason', label: 'Mason', image: masonImg, color: 'bg-slate-500' },
  { key: 'plumber', label: 'Plumber', image: plumberImg, color: 'bg-blue-500' },
  { key: 'house_cleaner', label: 'House Cleaner', image: cleanerImg, color: 'bg-purple-500' },
  { key: 'painter', label: 'Painter', image: painterImg, color: 'bg-rose-500' },
];

export const getServiceByKey = (key: ServiceKey) => services.find(s => s.key === key);
