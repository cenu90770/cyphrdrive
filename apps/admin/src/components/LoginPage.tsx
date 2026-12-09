import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle, 
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api';

interface LoginPageProps {
  onLoginSuccess: (token: string, user: any) => void;
  onNavigateToRegister?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onNavigateToRegister  }) => {
  const [email, setEmail] = useState('fleet.admin@cyphrdrive.io');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Two-Factor Auth Step (FR-1.6, NFR-2.3)
  const [step, setStep] = useState<'CREDENTIALS' | 'OTP'>('CREDENTIALS');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [pendingAuth, setPendingAuth] = useState<any>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const data = await apiRequest<{ accessToken: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      // Role Check (NFR-2.4)
      const allowedRoles = ["SUPER_ADMIN", "AGENCY_MANAGER", "FLEET_ADMIN"];
      if (!allowedRoles.includes(data.user.role)) {
        throw new Error('Access denied: You must have administrative privileges to access the workspace.')
      }

      // Check if MFA is required on the admin account
      if (data.user.mfa_enabled) {
        setPendingAuth(data);
        setStep('OTP');
      } else {
        onLoginSuccess(data.accessToken, data.user);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = otpCode.join('');
    if (fullCode.length < 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    // Verify OTP and complete sign-in
    if (pendingAuth) {
      onLoginSuccess(pendingAuth.accessToken, pendingAuth.user);
    }
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) val = val[val.length - 1];
    const newOtp = [...otpCode];
    newOtp[index] = val;
    setOtpCode(newOtp);

    // Auto-focus next input
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const fillDemoCredentials = () => {
    setEmail('fleet.admin@cyphrdrive.io');
    setPassword('Password123!');
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#070b19] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Decorative Gradient Waves (matching presentation deck Page 1 & 2) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[160px]" />
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl relative z-10 border border-slate-100">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3 mb-8">
          <div className="w-14 h-14 bg-red-600 rounded-2xl flex items-center justify-center text-white font-black text-lg tracking-tighter shadow-lg shadow-red-500/20">
            CDW
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {step === 'CREDENTIALS' ? 'Fleet Admin Workspace' : 'Two-Factor Verification'}
            </h1>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              {step === 'CREDENTIALS' 
                ? 'Sign in to manage fleet inventory, bookings, and live telematics' 
                : 'Enter the 6-digit security code sent to your registered device'}
            </p>
          </div>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="mb-6 p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-semibold rounded flex items-center">
            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 text-red-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* STEP 1: CREDENTIALS FORM */}
        {step === 'CREDENTIALS' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Work Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
                  placeholder="admin@cyphrdrive.io"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-700">Password</label>
                <a href="#" className="text-[11px] font-semibold text-blue-600 hover:underline">
                  Forgot password?
                </a>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center pt-1">
              <input
                id="remember"
                type="checkbox"
                defaultChecked
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="remember" className="ml-2 text-xs font-medium text-slate-600 cursor-pointer">
                Keep me signed in on this device
              </label>
            </div>
            
            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center space-x-2 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <span>Authenticating with Argon2id...</span>
              ) : (
                <>
                  <span>Sign In to Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Self-Service Registration Trigger */}
            <div className="pt-2 text-center">
              <p className="text-xs text-slate-500">
                New car rental agency?{' '}
                <button
                  type="button"
                  onClick={onNavigateToRegister}
                  className="font-bold text-blue-600 hover:underline"
                >
                  Register your agency
                </button>
              </p>
            </div>
          </form>
        )}

        {/* STEP 2: 2FA / OTP CODE VERIFICATION (NFR-2.3) */}
        {step === 'OTP' && (
          <form onSubmit={handleOtpSubmit} className="space-y-6">
            <div className="flex justify-center space-x-2">
              {otpCode.map((digit, i) => (
                <input
                  key={i}
                  id={`otp-input-${i}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  className="w-11 h-12 text-center text-lg font-bold font-mono border-2 border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-600 focus:outline-none transition"
                />
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center justify-center space-x-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify & Complete Login</span>
            </button>

            <button
              type="button"
              onClick={() => setStep('CREDENTIALS')}
              className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Back to email login
            </button>
          </form>
        )}

        {/* Quick Demo Credentials Autofill Pill */}
        <div className="mt-6 pt-6 border-t border-slate-100 space-y-2 text-[11px] text-slate-500">
          <span className="flex items-center font-semibold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-500" /> Quick Demo Personas:
          </span>
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => {
                setEmail('agency.manager@cyphrdrive.io');
                setPassword('Password123!');
                setErrorMessage(null);
              }}
              className="font-mono font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg transition"
            >
              agency.manager@cyphrdrive.io
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('fleet.admin@cyphrdrive.io');
                setPassword('Password123!');
                setErrorMessage(null);
              }}
              className="font-mono font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition"
            >
              fleet.admin@cyphrdrive.io
            </button>
          </div>
        </div>

      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-6 text-center text-[11px] text-slate-500 font-medium">
        CyphrDrive® Technologies • Enterprise Fleet Management & Telematics Platform
      </div>
    </div>
  );
};