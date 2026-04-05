import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getServiceByKey, ServiceKey } from '@/lib/services';
import { CalendarDays, MapPin, Clock } from 'lucide-react';

const BookService = () => {
  const { serviceKey } = useParams<{ serviceKey: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [workLocation, setWorkLocation] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');

  const service = getServiceByKey(serviceKey as ServiceKey);

  if (!service) {
    return <div className="min-h-screen bg-background"><Header /><p className="text-center py-20 text-2xl">Service not found</p></div>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login/client');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.from('bookings').insert({
        client_id: user.id,
        service_type: service.key,
        work_location: workLocation,
        booking_date: bookingDate,
        booking_time: bookingTime,
        assigned_at: new Date().toISOString(),
      } as any);
      if (error) throw error;
      toast.success('Booking created!');
      navigate('/client-dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Failed to book');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-md">
        <div className="bg-card rounded-2xl shadow-lg overflow-hidden">
          <img src={service.image} alt={service.label} className="w-full h-48 object-cover" />
          <div className="p-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-card-foreground mb-6 font-nunito">
              Book {service.label}
            </h1>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-lg font-bold flex items-center gap-2">
                  <MapPin className="h-5 w-5" /> Work Location
                </Label>
                <Input
                  className="h-14 text-lg"
                  placeholder="Where is the work?"
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label className="text-lg font-bold flex items-center gap-2">
                  <CalendarDays className="h-5 w-5" /> Date
                </Label>
                <Input
                  className="h-14 text-lg"
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label className="text-lg font-bold flex items-center gap-2">
                  <Clock className="h-5 w-5" /> Time
                </Label>
                <Input
                  className="h-14 text-lg"
                  type="time"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" className="w-full h-14 text-xl font-bold" disabled={loading}>
                {loading ? 'Booking...' : 'Confirm Booking'}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default BookService;
