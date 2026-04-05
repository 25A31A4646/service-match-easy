import { ServiceInfo } from '@/lib/services';

interface ServiceCardProps {
  service: ServiceInfo;
  onSelect: (key: string) => void;
}

const ServiceCard = ({ service, onSelect }: ServiceCardProps) => {
  return (
    <button
      onClick={() => onSelect(service.key)}
      className="group relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-[1.03] focus:outline-none focus:ring-4 focus:ring-ring w-full"
    >
      <div className="aspect-square w-full overflow-hidden">
        <img
          src={service.image}
          alt={service.label}
          loading="lazy"
          width={640}
          height={640}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
      </div>
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 sm:p-6">
        <span className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-lg font-nunito">
          {service.label}
        </span>
      </div>
    </button>
  );
};

export default ServiceCard;
