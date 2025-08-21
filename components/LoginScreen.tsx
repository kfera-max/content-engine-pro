import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ForgotPasswordModal } from './ForgotPasswordModal';

export const LoginScreen: React.FC = () => {
  const { login, signUp } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (isSignUp) {
        await signUp(email, name, password);
      } else {
        await login(email, password, rememberMe);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    }
  };

  const toggleAuthMode = () => {
    setIsSignUp(!isSignUp);
    setError(null);
    setEmail('');
    setPassword('');
    setName('');
  };

  return (
    <>
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-md p-8 space-y-6 bg-card rounded-2xl shadow-2xl border border-border">
          <div className="text-center">
             <div className="mx-auto w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
            <h1 className="text-3xl font-bold text-card-foreground tracking-tight">{isSignUp ? 'Create an Account' : 'Content Engine Pro'}</h1>
            <p className="mt-2 text-card-foreground/80">{isSignUp ? 'Get started with your new account' : 'Sign in to continue'}</p>
          </div>
          
          <form className="space-y-4" onSubmit={handleSubmit}>
            {isSignUp && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-card-foreground/80 mb-1">Full Name</label>
                <input 
                  id="name" 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-ring"
                  required
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-card-foreground/80 mb-1">Email Address</label>
              <input 
                id="email" 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-ring"
                required
              />
            </div>
            <div>
              <label htmlFor="password"  className="block text-sm font-medium text-card-foreground/80 mb-1">Password</label>
              <input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-secondary border border-border rounded-md px-4 py-2 text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-ring"
                required
                minLength={8}
              />
            </div>
            
            {!isSignUp && (
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="remember-me" className="flex items-center text-card-foreground/80 cursor-pointer select-none">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-border bg-secondary text-primary focus:ring-ring focus:ring-offset-card"
                  />
                  <span className="ml-2">Remember me</span>
                </label>
                <button type="button" onClick={() => setIsForgotPasswordOpen(true)} className="font-medium text-primary hover:underline">Forgot password?</button>
              </div>
            )}
            
            {error && <p className="text-sm text-destructive text-center">{error}</p>}

            <button
              type="submit"
              className="w-full flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-primary-foreground bg-primary hover:bg-primary/90 transition-transform hover:scale-105 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
            >
              {isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>
          <div className="text-center text-sm">
              <span className="text-card-foreground/80">{isSignUp ? "Already have an account?" : "Don't have an account?"} </span>
              <button type="button" onClick={toggleAuthMode} className="font-medium text-primary hover:underline">
                  {isSignUp ? 'Sign in' : 'Sign up'}
              </button>
          </div>
        </div>
      </div>
      {isForgotPasswordOpen && (
        <ForgotPasswordModal
          isOpen={isForgotPasswordOpen}
          onClose={() => setIsForgotPasswordOpen(false)}
        />
      )}
    </>
  );
};