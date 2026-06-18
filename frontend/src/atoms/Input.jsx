import { colorThemeMap } from '../utils/theme';

const Input = ({
  colorTheme, // 'p' | 's' | 'm'
  hasIcon = false, // adjusts left padding to accommodate icons
  customBg = 'bg-white/20',
  customBorder,
  customFocusBg = 'focus:bg-white/50',
  customFocusBorder = '',
  customFocusRing = 'focus:ring-4',
  customFocusRingColor = '',
  className = '',
  type = 'text',
  placeholder,
  value,
  onChange,
  isLiquidGlass = true,
  ...props
}) => {
  const theme = colorThemeMap[colorTheme] || colorThemeMap.p;

  const baseClasses = 'w-full rounded-2xl py-3 pr-4 text-sm font-bold transition-all placeholder:text-m300 outline-none ';
  const paddingLeftClass = hasIcon ? 'pl-12' : 'pl-6';

  const defaultFocusBorder = customFocusBorder || theme.focusBorder;
  const defaultFocusRingColor = customFocusRingColor || theme.ring;

  const styleClasses = `${customBg} ${customBorder} ${customFocusBg} ${defaultFocusBorder} ${customFocusRing} ${defaultFocusRingColor} ${isLiquidGlass && 'liquid-glass'}`;

  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className={`${baseClasses} ${paddingLeftClass} ${styleClasses} ${className}`}
      {...props}
    />
  );
};

export default Input;
