import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogOut, User, Wrench } from 'lucide-react';

const Header = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border shadow-sm">
      <div className="container mx-auto flex items-center justify-between py-3 px-4">
        <button onClick={() => navigate('/')} className="flex items-center gap-2">
          <Wrench className="h-8 w-8 text-primary" />
          <span className="text-xl sm:text-2xl font-extrabold text-foreground font-nunito">
            Smart Resource
          </span>
        </button>

        <div className="flex items-center gap-2">
          {user && profile ? (
            <>
              <Button
                variant="ghost"
                size="lg"
                className="text-base font-bold"
                onClick={() => navigate(profile.user_type === 'worker' ? '/worker-dashboard' : '/client-dashboard')}
              >
                <User className="h-5 w-5 mr-1" />
                <span className="hidden sm:inline">{profile.name || 'Dashboard'}</span>
              </Button>
              <Button variant="outline" size="lg" onClick={signOut}>
                <LogOut className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" className="text-lg font-bold px-6" onClick={() => navigate('/login/client')}>
                <User className="h-5 w-5 mr-2" />
                Client
              </Button>
              <Button size="lg" variant="secondary" className="text-lg font-bold px-6" onClick={() => navigate('/login/worker')}>
                <Wrench className="h-5 w-5 mr-2" />
                Worker
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
