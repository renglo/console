import { useEffect, useState } from "react";

import { fetchPortfolioRole, type PortfolioRole } from "@/lib/portfolio-role";

const closed: PortfolioRole = {
  role: "member",
  canAdminister: false,
  canOwn: false,
  userId: "",
};

export function usePortfolioRole(portfolioId: string | undefined) {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<PortfolioRole>(closed);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!portfolioId) {
      setLoading(false);
      setRole(closed);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchPortfolioRole(portfolioId)
      .then((next) => {
        if (cancelled) return;
        setRole(next);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setRole(closed);
        setError(err instanceof Error ? err.message : "Could not read access.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [portfolioId]);

  return { loading, error, ...role };
}
