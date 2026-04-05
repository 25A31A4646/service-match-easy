import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { supabase } from '@/integrations/supabase/client';
import { getServiceByKey, ServiceKey } from '@/lib/services';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, MapPin, Clock, CheckCircle, Truck, Power, AlertTriangle, XCircle } from 'lucide-react';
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
  client_id: string;
  worker_id: string | null;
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

const WorkerDashboard = () => {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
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

  const updateBookingStatus = async (bookingId: string, newStatus: string) => {
    if (!user) return;
    const booking = bookings.find(b => b.id === bookingId);
    if (newStatus === 'accepted' && booking?.client_id === user.id) {
      toast.error('You cannot accept your own job');
      return;
    }
    const updateData: Record<string, any> = { status: newStatus as any };
    if (newStatus === 'accepted') {
      updateData.worker_id = user.id;
      updateData.assigned_at = new Date().toISOString();
    }
    const { error } = await supabase
      .from('bookings')
      .update(updateData)
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to update job');
      return;
    }
    toast.success(
      newStatus === 'accepted' ? 'Job accepted!' :
      newStatus === 'on_the_way' ? 'On the way!' :
      'Marked as completed!'
    );
    fetchBookings();
  };

  const rejectBooking = async (bookingId: string) => {
    if (!user) return;
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    const { error } = await supabase
      .from('bookings')
      .update({
        worker_id: null,
        status: 'pending' as any,
        assigned_at: null,
        rejected_workers: [...((booking as any).rejected_workers || []), user.id],
      } as any)
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to reject job');
      return;
    }
    toast.success('Job rejected. It will be sent to another worker.');
    fetchBookings();
  };

  const quitJob = async (bookingId: string) => {
    if (!user) return;
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    // Reset booking to pending so backup worker can be assigned
    const { error } = await supabase
      .from('bookings')
      .update({
        worker_id: null,
        status: 'pending' as any,
        assigned_at: new Date().toISOString(),
        rejected_workers: [...((booking as any).rejected_workers || []), user.id],
      } as any)
      .eq('id', bookingId);
    if (error) {
      toast.error('Failed to quit job');
      return;
    }

    // Increment quit_count on worker profile
    const newQuitCount = ((profile as any)?.quit_count || 0) + 1;
    await supabase
      .from('profiles')
      .update({ quit_count: newQuitCount } as any)
      .eq('user_id', user.id);

    if (newQuitCount >= 3) {
      toast.error('Warning! You quit too many times. Your rating may go down.');
    } else {
      toast.success('You quit the job. It will go to another worker.');
    }
    await refreshProfile();
    fetchBookings();
  };

  const handleDeactivate = async () => {
    if (!user) return;
    const hasPending = bookings.some(
      (b) => b.worker_id === user.id && (b.status === 'accepted' || b.status === 'on_the_way')
    );
    if (hasPending) {
      toast.error('Finish your jobs first!');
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
          <p className="text-lg text-muted-foreground mb-6">You have stopped working.</p>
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
            Hello, {profile?.name || 'Worker'}! 🔧
          </h1>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="lg" className="text-base font-bold">
                <Power className="h-5 w-5 mr-2" />
                Stop Working
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-xl font-extrabold">Stop Working?</AlertDialogTitle>
                <AlertDialogDescription className="text-lg">
                  You will not get new jobs. Are you sure?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-12 text-lg">No, keep working</AlertDialogCancel>
                <AlertDialogAction className="h-12 text-lg bg-destructive" onClick={handleDeactivate}>
                  Yes, stop
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <p className="text-muted-foreground text-lg mb-6">
          {profile?.profession ? `${getServiceByKey(profile.profession as ServiceKey)?.label} jobs` : 'Your jobs'}
        </p>

        {bookings.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl shadow">
            <p className="text-xl text-muted-foreground">No job requests yet. Check back later!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.filter(b => b.client_id !== user?.id).map((b) => {
              const svc = getServiceByKey(b.service_type as ServiceKey);
              const isMyJob = b.worker_id === user?.id;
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

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                      {b.status === 'pending' && !b.worker_id && (
                        <Button size="lg" className="h-14 text-lg font-bold" onClick={() => updateBookingStatus(b.id, 'accepted')}>
                          <CheckCircle className="h-6 w-6 mr-2" />
                          Accept Job
                        </Button>
                      )}
                      {b.status === 'pending' && !b.worker_id && (
                        <Button size="lg" variant="destructive" className="h-14 text-lg font-bold" onClick={() => rejectBooking(b.id)}>
                          <XCircle className="h-6 w-6 mr-2" />
                          Reject Job
                        </Button>
                      )}
                      {b.status === 'accepted' && isMyJob && (
                        <Button size="lg" className="h-14 text-lg font-bold bg-blue-600 hover:bg-blue-700" onClick={() => updateBookingStatus(b.id, 'on_the_way')}>
                          <Truck className="h-6 w-6 mr-2" />
                          On the Way
                        </Button>
                      )}
                      {b.status === 'on_the_way' && isMyJob && (
                        <Button size="lg" className="h-14 text-lg font-bold bg-green-600 hover:bg-green-700" onClick={() => updateBookingStatus(b.id, 'completed')}>
                          <CheckCircle className="h-6 w-6 mr-2" />
                          Mark Work Completed
                        </Button>
                      )}
                      {(b.status === 'accepted' || b.status === 'on_the_way') && isMyJob && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="lg" variant="destructive" className="h-14 text-lg font-bold">
                              <XCircle className="h-6 w-6 mr-2" />
                              Quit Job
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-xl font-extrabold">Are you sure to quit?</AlertDialogTitle>
                              <AlertDialogDescription className="text-lg">
                                This job will go to another worker.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="h-12 text-lg">No</AlertDialogCancel>
                              <AlertDialogAction className="h-12 text-lg bg-destructive" onClick={() => quitJob(b.id)}>
                                Yes, Quit
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      {b.status === 'accepted' && isMyJob && (
                        <p className="text-primary font-bold text-sm self-center">✅ You accepted this job</p>
                      )}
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

export default WorkerDashboard;
