import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import toast from 'react-hot-toast';

export default function AuthPage() {
  const { login, register } = useStore();
  const [mode, setMode] = useState('login'); // login | register
  const [loading, setLoading] = useState(false);

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regPhone, setRegPhone] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return toast.error('Please fill in all fields');
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    }
    setLoading(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regUsername || !regEmail || !regPassword || !regDisplayName) {
      return toast.error('Please fill in all required fields');
    }
    setLoading(true);
    try {
      await register({
        username: regUsername,
        email: regEmail,
        password: regPassword,
        display_name: regDisplayName,
        phone: regPhone,
      });
      toast.success('Welcome to Talk2Me!');
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    }
    setLoading(false);
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-whatsapp-dark overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-primary-600/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
            className="w-20 h-20 rounded-full bg-primary-500 flex items-center justify-center mb-4 shadow-lg shadow-primary-500/30"
          >
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.05-.67.175-.168.221-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334-.145.047-.31.07-.471-.048-.168-.168-.639-.925-.784-1.085-.145-.16-.31-.233-.506-.1-.296.149-1.26.61-2.393.726-.927.124-1.878-.052-2.82-.334-.145-.047-.31-.07-.471.048-.168.168-.639.925-.784 1.085-.145.16-.31.233-.506.1-.296-.149-1.26-.61-2.393-.726-.927-.124-1.878.052-2.82.334z"/>
              <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z"/>
            </svg>
          </motion.div>
          <h1 className="text-3xl font-bold text-white mb-1">Talk2Me</h1>
          <p className="text-gray-400 text-sm">Connect with anyone, anywhere</p>
        </div>

        {/* Auth card */}
        <div className="bg-whatsapp-panel rounded-2xl shadow-2xl p-6 border border-whatsapp-border">
          {/* Tabs */}
          <div className="flex mb-6 bg-whatsapp-input rounded-lg p-1">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all
                ${mode === 'login' ? 'bg-primary-500 text-white shadow-sm' : 'text-gray-400 hover:text-gray-300'}`}
            >
              Log In
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all
                ${mode === 'register' ? 'bg-primary-500 text-white shadow-sm' : 'text-gray-400 hover:text-gray-300'}`}
            >
              Sign Up
            </button>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.form
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onSubmit={handleLogin}
                className="space-y-4"
              >
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Email</label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Password</label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Logging in...' : 'Log In'}
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="register"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onSubmit={handleRegister}
                className="space-y-4"
              >
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Display Name *</label>
                  <Input
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="John Doe"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Username *</label>
                  <Input
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="johndoe"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Email *</label>
                  <Input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Password *</label>
                  <Input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-1 block">Phone (optional)</label>
                  <Input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+1 234 567 890"
                    className="bg-whatsapp-input border-whatsapp-border text-white"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Creating account...' : 'Sign Up'}
                </Button>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              End-to-end encrypted • Your messages stay private
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
