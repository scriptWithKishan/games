const Card = ({ children, className = '' }) => (
  <div className={`rounded-none border-2 border-black bg-[#18151f] p-5 text-[#fff7df] shadow-[8px_8px_0_#000] ${className}`}>
    {children}
  </div>
)

export default Card
