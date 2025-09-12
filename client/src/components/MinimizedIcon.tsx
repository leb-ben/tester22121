interface MinimizedIconProps {
  onExpand: () => void;
}

export function MinimizedIcon({ onExpand }: MinimizedIconProps) {
  return (
    <div 
      className="minimized-icon" 
      onClick={onExpand}
      data-testid="minimized-icon"
    >
      <i className="fas fa-shield-alt text-xl text-white"></i>
    </div>
  );
}
