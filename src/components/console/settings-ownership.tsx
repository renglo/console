import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { usePortfolioRole } from "@/lib/use-portfolio-role";

interface Maintainer {
  user_id: string;
  email: string;
  name: string;
}

function roleCopy(role: "owner" | "maintainer" | "member") {
  if (role === "owner") {
    return "You hold this portfolio. You can delete it, and you choose who else may run it. A maintainer can edit the portfolio, its organizations, and its extensions, and can grant those to teams.";
  }
  if (role === "maintainer") {
    return "You can edit this portfolio, its organizations, and its extensions, and grant them to teams. The owner appoints maintainers and is the only person who can delete the portfolio.";
  }
  return "You can create teams and invite people. Editing this portfolio, its organizations, and its extensions, and granting those to teams, is limited to the owner and maintainers.";
}

export default function SettingsOwnership() {
  const { toast } = useToast();
  const location = useLocation();
  const portfolioId = location.pathname.split("/")[1];
  const access = usePortfolioRole(portfolioId);
  const [maintainers, setMaintainers] = useState<Maintainer[]>([]);
  const [person, setPerson] = useState("");
  const [saving, setSaving] = useState(false);
  const [listError, setListError] = useState("");

  const loadMaintainers = useCallback(async () => {
    if (!access.canOwn) {
      setMaintainers([]);
      return;
    }
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioId}/maintainers`,
      { headers: { Authorization: `Bearer ${sessionStorage.accessToken}` } },
    );
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(body?.message || "Could not list maintainers.");
    }
    setMaintainers(Array.isArray(body) ? body : []);
  }, [access.canOwn, portfolioId]);

  useEffect(() => {
    if (access.loading || !access.canOwn) return;
    loadMaintainers()
      .then(() => setListError(""))
      .catch((err: unknown) => {
        setListError(err instanceof Error ? err.message : "Could not list maintainers.");
      });
  }, [access.loading, access.canOwn, loadMaintainers]);

  const assign = async (event: FormEvent) => {
    event.preventDefault();
    const value = person.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      const payload = value.includes("@") ? { email: value } : { user_id: value };
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioId}/maintainers`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.accessToken}`,
          },
          body: JSON.stringify(payload),
        },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast({
          title: "Could not assign maintainer",
          description: body?.message || "The owner is the only person who can assign a maintainer.",
        });
        return;
      }
      setPerson("");
      await loadMaintainers();
      toast({
        title: "Maintainer assigned",
        description: body?.document?.email || body?.document?.user_id || value,
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (userId: string) => {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioId}/maintainers/${userId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionStorage.accessToken}` },
      },
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      toast({
        title: "Could not remove maintainer",
        description: body?.message || "The owner is the only person who can remove a maintainer.",
      });
      return;
    }
    await loadMaintainers();
  };

  return (
    <div className="grid gap-6 overflow-y-auto max-h-[calc(100vh-180px)]">
      <Card>
        <CardHeader>
          <CardTitle>Ownership</CardTitle>
          <CardDescription>
            {access.loading ? "Checking your access…" : roleCopy(access.role)}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {!access.loading && (
            <div className="flex items-center gap-2">
              <Badge variant={access.role === "owner" ? "portfolio" : "secondary"}>
                {access.role === "owner" ? "Owner" : access.role === "maintainer" ? "Maintainer" : "Member"}
              </Badge>
              {access.error ? (
                <span className="text-xs text-muted-foreground">{access.error}</span>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {access.canOwn && (
        <Card>
          <CardHeader>
            <CardTitle>Maintainers</CardTitle>
            <CardDescription>
              A maintainer runs the portfolio. They cannot delete it or appoint other maintainers.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={assign}>
              <Input
                value={person}
                onChange={(event) => setPerson(event.target.value)}
                placeholder="Email or user id"
                aria-label="Maintainer email or user id"
              />
              <Button type="submit" disabled={saving || !person.trim()}>
                Assign
              </Button>
            </form>
            {listError ? (
              <div className="text-xs text-muted-foreground">{listError}</div>
            ) : maintainers.length === 0 ? (
              <div className="text-xs text-muted-foreground">No maintainers</div>
            ) : (
              <ul className="grid gap-3">
                {maintainers.map((maintainer) => (
                  <li key={maintainer.user_id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium">
                        {maintainer.name || maintainer.email || maintainer.user_id}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {maintainer.email ? `${maintainer.email} · ` : ""}
                        {maintainer.user_id}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => remove(maintainer.user_id)}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
