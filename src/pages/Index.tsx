import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import ServiceCard from '@/components/ServiceCard';
import Header from '@/components/Header';
import { services } from '@/lib/services';

const Index = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const handleServiceSelect = (serviceKey: string) => {
    if (user && profile?.user_type === 'client') {
      navigate(`/book/${serviceKey}`);
    } else {
      navigate('/login/client');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-center text-foreground mb-2 font-nunito">
          What do you need?
        </h1>
        <p className="text-center text-muted-foreground text-lg mb-8">
          Tap a service to book
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 max-w-5xl mx-auto">
          {services.map((service) => (
            <ServiceCard
              key={service.key}
              service={service}
              onSelect={handleServiceSelect}
            />
          ))}
        </div>
      </main>
    </div>
  );
};

export default Index;
