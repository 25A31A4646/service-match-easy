import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { supabase } from '@/integrations/supabase/client';
import { getServiceByKey, ServiceKey } from '@/lib/services';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, MapPin, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Booking {
  id: string;
  service_type: string;
  work_location: string;
  booking_date: string;
  booking_time: string;
  status: string;
  client_id: string;
  worker_id: string | null;
}

const WorkerDashboard = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login/worker');
    }
  }, [authLoading, user, navigate]);

  const fetchBookings = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*')
      .order('booking_date', { ascending: false });
    setBookings((data as Booking[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const acceptJob = async (bookingId: string) => {
    if (!user) return;
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'accepted', worker_id: user.id })
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to accept job');
      return;
    }
    toast.success('Job accepted!');
    fetchBookings();
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-background"><Header /><p className="text-center py-20 text-2xl">Loading...</p></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2 font-nunito">
          Hello, {profile?.name || 'Worker'}! 🔧
        </h1>
        <p className="text-muted-foreground text-lg mb-6">
          {profile?.profession ? `${getServiceByKey(profile.profession as ServiceKey)?.label} jobs` : 'Your jobs'}
        </p>

        {bookings.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl shadow">
            <p className="text-xl text-muted-foreground">No job requests yet. Check back later!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const svc = getServiceByKey(b.service_type as ServiceKey);
              return (
                <div key={b.id} className="bg-card rounded-2xl shadow p-4 flex gap-4 items-start">
                  {svc && (
                    <img src={svc.image} alt={svc.label} className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg font-extrabold text-card-foreground">{svc?.label}</span>
                      <Badge className={`${b.status === 'pending' ? 'bg-yellow-500' : 'bg-green-500'} text-white text-xs`}>
                        {b.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-2">
                      <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{b.work_location}</span>
                      <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{b.booking_date}</span>
                      <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{b.booking_time}</span>
                    </div>
                    {b.status === 'pending' && (
                      <Button size="lg" className="text-lg font-bold" onClick={() => acceptJob(b.id)}>
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Accept Job
                      </Button>
                    )}
                    {b.status === 'accepted' && b.worker_id === user?.id && (
                      <p className="text-primary font-bold text-sm">✅ You accepted this job</p>
                    )}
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

export default WorkerDashboard;
