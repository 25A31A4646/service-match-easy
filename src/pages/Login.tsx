import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { services } from '@/lib/services';
import { User, Wrench } from 'lucide-react';

const Login = () => {
  const { type } = useParams<{ type: 'client' | 'worker' }>();
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [profession, setProfession] = useState('');

  const isWorker = type === 'worker';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignUp) {
        const metadata: Record<string, string> = {
          name,
          phone,
          location,
          user_type: isWorker ? 'worker' : 'client',
        };
        if (isWorker && profession) {
          metadata.profession = profession;
        }
        await signUp(email, password, metadata);
        toast.success('Account created! You can now log in.');
        setIsSignUp(false);
      } else {
        await signIn(email, password);
        toast.success('Welcome back!');
        navigate(isWorker ? '/worker-dashboard' : '/client-dashboard');
      }
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-md">
        <div className="bg-card rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="flex items-center justify-center gap-3 mb-6">
            {isWorker ? (
              <Wrench className="h-10 w-10 text-secondary" />
            ) : (
              <User className="h-10 w-10 text-primary" />
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-card-foreground font-nunito">
              {isWorker ? 'Worker' : 'Client'} {isSignUp ? 'Sign Up' : 'Login'}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <Label className="text-lg font-bold">Name</Label>
                  <Input
                    className="h-14 text-lg"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-lg font-bold">Phone Number</Label>
                  <Input
                    className="h-14 text-lg"
                    placeholder="Phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label className="text-lg font-bold">Location</Label>
                  <Input
                    className="h-14 text-lg"
                    placeholder="Your city / area"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </div>
                {isWorker && (
                  <div>
                    <Label className="text-lg font-bold">Profession</Label>
                    <Select value={profession} onValueChange={setProfession} required>
                      <SelectTrigger className="h-14 text-lg">
                        <SelectValue placeholder="Select your work" />
                      </SelectTrigger>
                      <SelectContent>
                        {services.map((s) => (
                          <SelectItem key={s.key} value={s.key} className="text-lg py-3">
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </>
            )}

            <div>
              <Label className="text-lg font-bold">Email</Label>
              <Input
                className="h-14 text-lg"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-lg font-bold">Password</Label>
              <Input
                className="h-14 text-lg"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <Button type="submit" size="lg" className="w-full h-14 text-xl font-bold" disabled={loading}>
              {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Log In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              className="text-primary font-bold text-lg underline"
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? 'Already have an account? Log in' : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
