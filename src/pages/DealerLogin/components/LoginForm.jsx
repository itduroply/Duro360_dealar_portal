import { useState } from 'react';
import Button from '../../../components/common/Button.jsx';
import { UserIcon, LockIcon, EyeIcon, EyeOffIcon, ArrowRightIcon } from './icons.jsx';

const FIELD =
  'h-[54px] w-full rounded-lg border border-[#E3E1DC] bg-white pl-14 pr-12 text-[15px] text-gray-800 placeholder:text-[#8F7D5A]/80 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10';

export default function LoginForm({
  email, setEmail, password, setPassword, rememberMe,
  setRememberMe, errorMessage, isSubmitting, onSubmit,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="relative mb-5">
        <span className="pointer-events-none absolute inset-y-0 left-5 flex items-center text-[#4B5A6B]">
          <UserIcon />
        </span>
        <input
          id="email"
          type="text"
          aria-label="Dealer Code"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Dealer Code"
          className={FIELD}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <div className="relative mb-5">
        <span className="pointer-events-none absolute inset-y-0 left-5 flex items-center text-[#4B5A6B]">
          <LockIcon />
        </span>
        <input
          id="password"
          type={showPassword ? 'text' : 'password'}
          aria-label="Password"
          autoComplete="current-password"
          placeholder="Password"
          className={FIELD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center px-4 text-[#4B5A6B] transition-colors hover:text-gray-800"
          tabIndex={-1}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>

      {/* "Remember me" is a local UI preference only. It does not change
          session length or send anything to the backend. */}
      <div className="mb-7 flex items-center justify-between text-sm">
        <label htmlFor="rememberMe" className="flex cursor-pointer items-center gap-3 text-[#2A3A4F]">
          <input
            id="rememberMe"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-5 w-5 cursor-pointer rounded border-gray-300 accent-brand-500"
          />
          Remember me
        </label>
        {/* There is no self-service reset yet, so this shows who to contact. */}
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          className="font-medium text-[#ED1C24] hover:underline"
        >
          Forgot password?
        </button>
      </div>

      {showHelp && (
        <div className="mb-5 rounded-lg border border-[#EBDDBC] bg-[#FDF8EC] p-4 text-sm text-gray-700" role="status">
          To reset your password, please contact your Duroply sales representative.
        </div>
      )}

      {errorMessage && (
        <div className="mb-5 rounded-lg border border-error-500 bg-error-50 p-4 text-sm text-gray-700" role="alert">
          {errorMessage}
        </div>
      )}

      <Button
        type="submit"
        isLoading={isSubmitting}
        className="h-[56px] w-full !bg-[#ED1C24] text-base font-semibold hover:!bg-[#D3201F] disabled:!bg-[#F08782]"
      >
        Sign In
        <ArrowRightIcon />
      </Button>
    </form>
  );
}
