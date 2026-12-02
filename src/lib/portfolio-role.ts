export type PortfolioRoleName = "owner" | "maintainer" | "member";

export interface PortfolioRole {
  role: PortfolioRoleName;
  canAdminister: boolean;
  canOwn: boolean;
  userId: string;
}

export function readPortfolioRole(body: unknown): PortfolioRole {
  const document = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const role = document.role === "owner" || document.role === "maintainer"
    ? document.role
    : "member";
  return {
    role,
    canAdminister: document.can_administer === true,
    canOwn: document.can_own === true,
    userId: typeof document.user_id === "string" ? document.user_id : "",
  };
}

export async function administeredPortfolios(
  portfolios: Record<string, { name?: string }>,
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    Object.entries(portfolios).map(async ([id, portfolio]) => {
      try {
        const role = await fetchPortfolioRole(id);
        if (!role.canAdminister) return null;
        return [id, portfolio.name || id] as const;
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(
    entries.filter((entry): entry is readonly [string, string] => entry !== null),
  );
}

export async function fetchPortfolioRole(portfolioId: string): Promise<PortfolioRole> {
  const response = await fetch(
    `${import.meta.env?.VITE_API_URL ?? ""}/_auth/portfolios/${portfolioId}/role`,
    {
      headers: { Authorization: `Bearer ${sessionStorage.accessToken}` },
    },
  );
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body?.message === "string" ? body.message : "Could not read access.";
    throw new Error(message);
  }
  return readPortfolioRole(body);
}
