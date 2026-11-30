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
        <p className="mt-5 max-w-sm text-base leading-relaxed text-[#3A3128] lg:text-lg">
          Stronger partners. Better business.
          <br />
          A brighter tomorrow.
        </p>

        <div className="-mx-6 mt-4 hidden min-h-0 flex-1 items-end lg:-mx-[4.5rem] lg:flex">
          {/* Scaled up from the bottom edge; the empty sky at the top may rise into the space beside the text. */}
          <img
            src={teamClimb}
            alt=""
            aria-hidden="true"
            className="pointer-events-none h-full max-h-full w-full origin-bottom scale-[1.15] select-none object-contain object-bottom"
          />
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex flex-col bg-[#FDFCF9] px-6 pb-8 pt-8 sm:px-12 lg:px-[4.5rem] lg:pt-14 xl:px-[6rem]">
        <div className="mx-auto flex w-full max-w-[490px] flex-1 flex-col animate-fade-in-up">
          <div className="my-auto py-8">
            <h2 className="font-['Jost'] text-4xl font-semibold tracking-tight text-[#34445A]">Welcome Back</h2>
            <p className="mb-8 mt-3 text-lg leading-snug text-[#2A3A4F]">
              Sign in to your account and continue
              <br />
              your journey with us.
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

          <div className="flex items-center gap-4 text-sm tracking-wide text-[#A99A7D]">
            <span className="h-px flex-1 bg-[#DCCFB4]" aria-hidden="true" />
            <span>People</span>
            <span aria-hidden="true">•</span>
            <span>Process</span>
            <span aria-hidden="true">•</span>
            <span>Progress</span>
            <span className="h-px flex-1 bg-[#DCCFB4]" aria-hidden="true" />
          </div>
        </div>
      </main>
    </div>
  );
}
