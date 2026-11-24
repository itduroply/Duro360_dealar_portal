import logo from '../../../assets/duroply-70-years.png';

// "70 Years of Excellence" mark, red on a transparent background.
export default function AnniversaryLogo({ className = '' }) {
  return <img src={logo} alt="Duroply 70 Years of Excellence" className={`w-auto max-w-none self-start object-contain ${className}`} />;
}
