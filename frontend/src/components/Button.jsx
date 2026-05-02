const variants = {
  primary: 'border-black bg-[#bbff2c] text-black shadow-[4px_4px_0_#000] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#000]',
  secondary: 'border-black bg-[#fff7df] text-black shadow-[4px_4px_0_#000] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#000]',
  danger: 'border-black bg-[#ff4f64] text-black shadow-[4px_4px_0_#000] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#000]',
  dark: 'border-[#fff7df] bg-black text-[#fff7df] shadow-[4px_4px_0_#fff7df] hover:-translate-y-0.5',
  cyan: 'border-black bg-[#43dfff] text-black shadow-[4px_4px_0_#000] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#000]',
}

const Button = ({ children, className = '', variant = 'primary', ...props }) => (
  <button
    className={`rounded-none border-2 px-4 py-2 text-sm font-black uppercase transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${variants[variant]} ${className}`}
    {...props}
  >
    {children}
  </button>
)

export default Button
