import logo from '../../../assets/duroply-70-years.png';

// "70 Years of Excellence" mark, red on a transparent background. The PNG has
// the 70 on top and "Years of Excellence" below it, so it is cut in two here
// and set side by side: the 70 on the left, the words beside it. Size it with
// a height class (e.g. h-24); the width follows.
const PART_70 = { aspectRatio: '959 / 560', backgroundPosition: 'top' };
const PART_TEXT = { aspectRatio: '959 / 384', backgroundPosition: 'bottom' };

export default function AnniversaryLogo({ className = '' }) {
  const part = (style, heightClass) => (
    <span
      aria-hidden="true"
      className={`block bg-no-repeat ${heightClass}`}
      style={{ ...style, backgroundImage: `url(${logo})`, backgroundSize: '100% auto' }}
    />
  );
  return (
    <span role="img" aria-label="Duroply 70 Years of Excellence" className={`flex shrink-0 items-center gap-3 self-start ${className}`}>
      {part(PART_70, 'h-full')}
      {part(PART_TEXT, 'h-[52%]')}
    </span>
  );
}
