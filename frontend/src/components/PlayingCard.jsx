const suitMap = {
  S: { label: '♠', color: 'text-stone-900' },
  H: { label: '♥', color: 'text-rose-600' },
  D: { label: '♦', color: 'text-rose-600' },
  C: { label: '♣', color: 'text-stone-900' },
}

const PlayingCard = ({ card }) => {
  if (!card || card === 'Hidden') {
    return <div className="grid h-20 w-14 place-items-center rounded-none border-2 border-black bg-[#bbff2c] text-xs font-black text-black shadow-[4px_4px_0_#000]">POKER</div>
  }

  const rank = card.slice(0, -1)
  const suit = suitMap[card.slice(-1)] || suitMap.S

  return (
    <div className={`flex h-20 w-14 flex-col justify-between rounded-none border-2 border-black bg-[#fff7df] p-2 text-lg font-black shadow-[4px_4px_0_#000] ${suit.color}`}>
      <span>{rank}</span>
      <span className="self-end">{suit.label}</span>
    </div>
  )
}

export default PlayingCard
