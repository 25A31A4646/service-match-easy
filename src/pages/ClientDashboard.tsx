import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { supabase } from '@/integrations/supabase/client';
import { services, getServiceByKey, ServiceKey } from '@/lib/services';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, MapPin, Clock } from 'lucide-react';

interface Booking {
  id: string;
  service_type: string;
  work_location: string;
  booking_date: string;
  booking_time: string;
  status: string;
  worker_id: string | null;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500',
  accepted: 'bg-green-500',
  completed: 'bg-blue-500',
  cancelled: 'bg-destructive',
};

const ClientDashboard = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login/client');
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    const fetchBookings = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('client_id', user.id)
        .order('booking_date', { ascending: false });
      setBookings((data as Booking[]) || []);
      setLoading(false);
    };
    fetchBookings();
  }, [user]);

  if (authLoading || loading) {
    return <div className="min-h-screen bg-background"><Header /><p className="text-center py-20 text-2xl">Loading...</p></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2 font-nunito">
          Hello, {profile?.name || 'Client'}! 👋
        </h1>
        <p className="text-muted-foreground text-lg mb-6">Your bookings</p>

        {/* Quick book buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          {services.map((s) => (
            <button
              key={s.key}
              onClick={() => navigate(`/book/${s.key}`)}
              className="flex flex-col items-center gap-1 p-3 rounded-xl bg-card shadow hover:shadow-lg transition-shadow"
            >
              <img src={s.image} alt={s.label} className="w-16 h-16 rounded-lg object-cover" />
              <span className="text-sm font-bold text-card-foreground">{s.label}</span>
            </button>
          ))}
        </div>

        {bookings.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl shadow">
            <p className="text-xl text-muted-foreground">No bookings yet. Tap a service above to book!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const svc = getServiceByKey(b.service_type as ServiceKey);
              return (
                <div key={b.id} className="bg-card rounded-2xl shadow p-4 flex gap-4 items-center">
                  {svc && (
                    <img src={svc.image} alt={svc.label} className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg font-extrabold text-card-foreground">{svc?.label}</span>
                      <Badge className={`${statusColors[b.status]} text-white text-xs`}>
                        {b.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{b.work_location}</span>
                      <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{b.booking_date}</span>
                      <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{b.booking_time}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default ClientDashboard;
