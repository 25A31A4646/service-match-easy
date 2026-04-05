import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { supabase } from '@/integrations/supabase/client';
import { services, getServiceByKey, ServiceKey } from '@/lib/services';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, MapPin, Clock, CheckCircle, Star, Power, AlertTriangle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface Booking {
  id: string;
  service_type: string;
  work_location: string;
  booking_date: string;
  booking_time: string;
  status: string;
  worker_id: string | null;
  rating: number | null;
  rejected_workers: string[] | null;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500',
  accepted: 'bg-green-500',
  on_the_way: 'bg-blue-500',
  completed: 'bg-primary',
  cancelled: 'bg-destructive',
  reassigned: 'bg-orange-500',
};

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  on_the_way: 'On the Way',
  completed: 'Completed',
  cancelled: 'Cancelled',
  reassigned: 'Reassigned',
};

const ClientDashboard = () => {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login/client');
    }
  }, [authLoading, user, navigate]);

  const fetchBookings = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*')
      .eq('client_id', user.id)
      .order('booking_date', { ascending: false });
    setBookings((data as Booking[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const confirmCompleted = async (bookingId: string) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'completed' as any })
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to confirm');
      return;
    }
    toast.success('Work confirmed!');
    setRatingBookingId(bookingId);
    fetchBookings();
  };

  const submitRating = async (bookingId: string, rating: number) => {
    const { error } = await supabase
      .from('bookings')
      .update({ rating } as any)
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to rate');
      return;
    }
    toast.success('Thank you for rating!');
    setRatingBookingId(null);
    fetchBookings();
  };

  const handleDeactivate = async () => {
    if (!user) return;
    const hasPending = bookings.some(
      (b) => b.status === 'pending' || b.status === 'accepted' || b.status === 'on_the_way'
    );
    if (hasPending) {
      toast.error('Cancel your bookings first!');
      return;
    }
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: false } as any)
      .eq('user_id', user.id);
    if (error) {
      toast.error('Failed to deactivate');
      return;
    }
    toast.success('Account deactivated');
    await refreshProfile();
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-background"><Header /><p className="text-center py-20 text-2xl">Loading...</p></div>;
  }

  const handleReactivate = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: true } as any)
      .eq('user_id', user.id);
    if (error) {
      toast.error('Failed to reactivate');
      return;
    }
    toast.success('Account reactivated!');
    await refreshProfile();
  };

  if (profile && !profile.is_active) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-16 text-center">
          <AlertTriangle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-foreground mb-4 font-nunito">Account Inactive</h1>
          <p className="text-lg text-muted-foreground mb-6">You have stopped using the app.</p>
          <Button size="lg" className="h-16 text-xl px-10 font-bold" onClick={handleReactivate}>
            <Power className="h-7 w-7 mr-3" />
            Reactivate My Account
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground font-nunito">
            Hello, {profile?.name || 'Client'}! 👋
          </h1>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="lg" className="text-base font-bold">
                <Power className="h-5 w-5 mr-2" />
                Stop Using App
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-xl font-extrabold">Stop Using App?</AlertDialogTitle>
                <AlertDialogDescription className="text-lg">
                  Your account will be deactivated. Are you sure?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-12 text-lg">No, keep using</AlertDialogCancel>
                <AlertDialogAction className="h-12 text-lg bg-destructive" onClick={handleDeactivate}>
                  Yes, stop
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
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
              const wasReassigned = b.rejected_workers && b.rejected_workers.length > 0;

              return (
                <div key={b.id} className="bg-card rounded-2xl shadow p-4 flex flex-col sm:flex-row gap-4 items-start">
                  {svc && (
                    <img src={svc.image} alt={svc.label} className="w-full sm:w-24 h-32 sm:h-24 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-lg font-extrabold text-card-foreground">{svc?.label}</span>
                      <Badge className={`${statusColors[b.status] || 'bg-muted'} text-white text-xs`}>
                        {statusLabels[b.status] || b.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-3">
                      <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{b.work_location}</span>
                      <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{b.booking_date}</span>
                      <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{b.booking_time}</span>
                    </div>

                    {/* New worker assigned notification */}
                    {wasReassigned && b.status === 'pending' && (
                      <div className="bg-orange-50 border-2 border-orange-300 rounded-xl p-4 mb-3">
                        <p className="text-orange-700 font-extrabold text-lg flex items-center gap-2">
                          <RefreshCw className="h-6 w-6" />
                          New worker assigned
                        </p>
                        <p className="text-orange-600 text-base">Finding the best worker for you</p>
                      </div>
                    )}

                    {wasReassigned && b.status === 'accepted' && (
                      <div className="bg-green-50 border-2 border-green-300 rounded-xl p-4 mb-3">
                        <p className="text-green-700 font-extrabold text-lg flex items-center gap-2">
                          <CheckCircle className="h-6 w-6" />
                          New worker accepted your job!
                        </p>
                      </div>
                    )}

                    {/* Worker finished - client needs to rate */}
                    {b.status === 'completed' && !b.rating && (
                      <div className="space-y-3">
                        <p className="text-green-600 font-bold text-lg">✅ Worker finished the work</p>
                        <div>
                          <p className="text-base font-bold text-card-foreground mb-2">Rate this work:</p>
                          <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => submitRating(b.id, star)}
                                className="p-2 rounded-lg hover:bg-accent transition-colors"
                              >
                                <Star className="h-10 w-10 text-yellow-400 fill-yellow-400" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Show rating if already rated */}
                    {b.rating && (
                      <div className="flex items-center gap-1">
                        {Array.from({ length: b.rating }).map((_, i) => (
                          <Star key={i} className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                        ))}
                        <span className="text-sm text-muted-foreground ml-1">Rated</span>
                      </div>
                    )}

                    {/* On the way status for client */}
                    {b.status === 'on_the_way' && (
                      <p className="text-blue-600 font-bold text-lg">🚗 Worker is on the way!</p>
                    )}

                    {b.status === 'accepted' && !wasReassigned && (
                      <p className="text-green-600 font-bold">✅ Worker accepted your job</p>
                    )}

                    {b.status === 'pending' && !wasReassigned && (
                      <p className="text-yellow-600 font-bold">⏳ Looking for a worker...</p>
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

export default ClientDashboard;
