interface GatewayReturnControlProps {
  onReturnToGateway: () => void;
  variant?: "editorial" | "immersive-light" | "immersive-dark";
}

/**
 * Universal one-click return control to the Gateway (`/`).
 * Distinct from `← RETURN TO THE MIND` (which returns from a chamber to the brain).
 */
export function GatewayReturnControl({
  onReturnToGateway,
  variant = "editorial",
}: GatewayReturnControlProps) {
  const variantClasses =
    variant === "immersive-dark"
      ? "border-white/25 bg-[#040714]/70 text-[#F8FAFC] hover:border-white/60 hover:bg-[#040714]/90 focus-visible:ring-white/80"
      : variant === "immersive-light"
      ? "border-[#111114]/20 bg-[#FAFAFA]/85 text-[#111114] hover:border-[#111114]/60 hover:bg-white focus-visible:ring-[#111114]"
      : "border-[#E6E1D6] bg-white text-[#141416] hover:border-[#B45309] hover:text-[#92400E] focus-visible:ring-[#B45309]";

  return (
    <button
      type="button"
      data-gateway-return="true"
      aria-label="Return to Gateway home"
      onClick={onReturnToGateway}
      className={`pointer-events-auto inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.12em] uppercase backdrop-blur-sm transition focus-visible:outline-none focus-visible:ring-2 ${variantClasses}`}
    >
      ← GATEWAY
    </button>
  );
}
