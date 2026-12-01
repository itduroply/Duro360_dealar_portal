import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { roleHome } from '../../routes/roleHome.js';
import LoginForm from './components/LoginForm.jsx';
import AnniversaryLogo from './components/AnniversaryLogo.jsx';
import teamClimb from '../../assets/login-team-climb.png';

// Dealer login page (/login), for Dealers only. Employees and Admins sign
// in through the separate employee-frontend app. Both apps use the same
// Supabase backend.
//
// Layout: cream story panel on the left (team climbing to the flag), plain
// sign-in panel on the right. Colours follow the Employee portal login.
// On mobile they stack and the artwork is hidden.
export default function DealerLogin() {
  const { loginDealer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const loggedInUser = await loginDealer(email, password);
      const redirectTo = location.state?.from?.pathname || roleHome(loggedInUser.roles);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Something went wrong. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-[#F6ECD6] lg:h-dvh lg:grid-cols-[56fr_44fr] lg:overflow-hidden">
      {/* Story panel */}
      <aside className="flex min-h-0 flex-col px-6 pb-6 pt-8 sm:px-12 lg:px-[4.5rem] lg:pt-14">
        <AnniversaryLogo className="h-20 lg:h-24" />

        <div className="mt-5">
          <h1 className="font-['Jost'] text-5xl font-bold leading-[0.95] tracking-tight lg:text-[clamp(3rem,5vw,5rem)]">
            <span className="block text-[#C8B99A]">We Grow</span>
            <span className="block text-[#ED1C24]">Together</span>
          </h1>
        </div>
        <p className="relative z-10 mt-5 max-w-sm text-base leading-relaxed text-[#3A3128] lg:text-lg">
          Stronger partners. Better business.
          <br />
          A brighter tomorrow.
        </p>

        <div className="-mx-6 mt-4 hidden min-h-0 flex-1 items-end justify-center lg:-mx-[4.5rem] lg:flex">
          {/* Shown whole (no scaling or clipping), anchored to the bottom edge. */}
          <img
            src={teamClimb}
            alt=""
            aria-hidden="true"
            className="pointer-events-none h-full max-h-full w-full select-none object-contain object-bottom"
          />
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex items-center justify-center bg-[#FBF8F1] px-6 py-10 sm:px-12 lg:px-10 xl:px-16">
        <div className="w-full max-w-[470px] animate-fade-in-up rounded-2xl border border-[#EFE7D6] bg-white p-8 shadow-[0_12px_40px_-12px_rgba(52,68,90,0.18)] sm:p-10">
          <div className="mb-3 h-1 w-12 rounded-full bg-[#ED1C24]" aria-hidden="true" />
          <h2 className="font-['Jost'] text-3xl font-semibold tracking-tight text-[#34445A]">Welcome Back</h2>
          <p className="mb-8 mt-2 text-base leading-snug text-[#5B6878]">
            Sign in to your account to continue.
          </p>

          <LoginForm
            email={email}
            setEmail={setEmail}
            password={password}
            setPassword={setPassword}
            rememberMe={rememberMe}
            setRememberMe={setRememberMe}
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
          />
        </div>
      </main>
    </div>
  );
}
