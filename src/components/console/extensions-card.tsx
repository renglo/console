import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DialogSwitch from "@/components/console/dialog-switch";
import DialogPut from "@/components/console/dialog-put";
import DialogDelete from "@/components/console/dialog-delete";
import DialogTags from "@/components/console/dialog-tags";
import DialogPreferences from "@/components/console/dialog-preferences";
import TeamToolRoles from "@/components/console/team-tool-roles";
import { orgsForExtensionAccess, PORTFOLIO_SCOPE_ORG, PORTFOLIO_SCOPE_ORG_LABEL } from "@/lib/sort-entities";
import { installableId, teamInstallableAccess } from "@/lib/auth-tree";
import { useState } from "react";

interface ExtensionsCardProps {
  extensiondoc: any;
  teamsdict: any;
  orgsdict: any;
  portfolioid: string;
  canAdminister?: boolean;
}

interface ToolOrgAccess {
  orgs: string[];
  roles: string[];
}

interface TeamToolsAccess {
  [key: string]: ToolOrgAccess;
}

interface Team {
  name: string;
  team_id: string;
  tools: TeamToolsAccess;
  extensions?: TeamToolsAccess;
  tools_access: string[];
}

interface Org {
  handle: string;
  name: string;
  org_id: string;
}

export default function ExtensionsCard({
  extensiondoc,
  teamsdict,
  orgsdict,
  portfolioid,
  canAdminister = false,
}: ExtensionsCardProps) {
  const [refresh, setRefresh] = useState(false);

  const refreshAction = () => {
    setRefresh((prev) => !prev);
    console.log(refresh);
  };

  const extensionId = installableId(extensiondoc);
  const entityType =
    extensiondoc.entity_type === "tool" ? "tool" : "extension";

  const orgEntries = orgsForExtensionAccess(orgsdict as Record<string, Org>).map(
    (org) => [org.org_id, org] as const,
  );

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-2">
        <CardDescription>
          @{extensiondoc.handle} id:{extensionId}
        </CardDescription>
        <CardTitle className="group text-lg">
          <span className="flex items-center gap-2">
            <Badge variant={entityType === "tool" ? "tool" : "extension"}>
              {entityType}
            </Badge>
            {extensiondoc.name}
            <span className={canAdminister && teamsdict ? "flex items-center gap-2" : "hidden"}>
              <DialogPut
                selectedKey="name"
                selectedValue={extensiondoc.name}
                refreshUp={refreshAction}
                title="Edit attribute"
                instructions="Modify the attribute and click save."
                path={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                method="PUT"
              />
              <DialogTags
                getUrl={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                putUrl={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                refreshUp={refreshAction}
                title="Extension tags"
              />
              <DialogPreferences
                getUrl={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                putUrl={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                refreshUp={refreshAction}
                title="Extension preferences"
              />
              <DialogDelete
                selectedKey="name"
                selectedValue={extensiondoc.name}
                refreshUp={refreshAction}
                title="Delete entity"
                instructions={`Are you sure you want to delete this extension?
                                All its assets (data, models, history) will be permanently deleted.`}
                path={`${import.meta.env.VITE_API_URL}/_auth/portfolios/${portfolioid}/tools/${extensionId}`}
                method="DELETE"
              />
            </span>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-xs text-muted-foreground">
          {extensiondoc.about} {extensiondoc.location}
        </div>
      </CardContent>
      <CardFooter className={teamsdict ? "min-w-0" : "hidden"}>
        <div className="flex w-full min-w-0 flex-col gap-2">
          <div className="border-t px-6 py-6 text-sm">
            <Badge variant="team">Teams</Badge> that have access to this extension{" "}
            <span className="font-semibold">({extensiondoc.name})</span>
          </div>
          <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-max min-w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th className="sticky left-0 z-20 w-40 min-w-40 border border-gray-300 bg-white p-2 text-left">
                  TEAMS
                </th>
                <th className="sticky left-40 z-20 min-w-[9rem] border border-gray-300 bg-white p-2 text-left">
                  <span className="text-xxs">ROLES</span>
                </th>
                {orgEntries.length ? (
                  orgEntries.map(([orgId, org]) => (
                    <th key={orgId} className="border border-gray-300 p-2 text-left">
                      <div className="flex flex-col items-center">
                        <span className="w-14 break-words text-xxs">
                          {orgId === PORTFOLIO_SCOPE_ORG ? PORTFOLIO_SCOPE_ORG_LABEL : org.name}
                        </span>
                      </div>
                    </th>
                  ))
                ) : (
                  <th className="border border-gray-300 p-2 text-left text-xxs text-muted-foreground">
                    No orgs
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {teamsdict && Object.keys(teamsdict).length > 0 ? (
                (Object.values(teamsdict) as Team[]).map((row: Team) => (
                  <tr key={row.team_id}>
                    <td className="sticky left-0 z-10 w-40 min-w-40 border border-gray-300 bg-white p-2 text-left align-middle">
                      {row.name}
                    </td>
                    <td className="sticky left-40 z-10 min-w-[9rem] border border-gray-300 bg-white p-2 text-left align-middle">
                      <TeamToolRoles
                        teamId={row.team_id}
                        teamName={row.name}
                        toolId={extensionId}
                        toolName={extensiondoc.name}
                        availableRoles={extensiondoc.roles || []}
                        assignedRoles={teamInstallableAccess(row, extensionId).roles || []}
                        refreshUp={refreshAction}
                        readOnly={!canAdminister}
                      />
                    </td>

                    {orgEntries.length ? (
                      orgEntries.map(([orgId, org]) =>
                        !canAdminister ? (
                          <td key={orgId} className="border border-gray-300 p-2 text-left align-middle text-xxs text-muted-foreground">
                            {teamInstallableAccess(row, extensionId).orgs?.includes(orgId) ? "Granted" : "—"}
                          </td>
                        ) : teamInstallableAccess(row, extensionId).orgs?.includes(orgId) ? (
                          <td key={orgId} className="border border-gray-300 p-2 text-left align-middle">
                            <DialogSwitch
                              refreshUp={refreshAction}
                              title="Please confirm:"
                              instructions={`Do you want to remove access to team (${row.name})
                                                            from extension ${extensiondoc.name}
                                                            in ${orgId === PORTFOLIO_SCOPE_ORG ? PORTFOLIO_SCOPE_ORG_LABEL : org.name}?`}
                              path={`${import.meta.env.VITE_API_URL}/_auth/teams/${row.team_id}/tools/${extensionId}/orgs/${orgId}`}
                              method="DELETE"
                              label=""
                            />
                          </td>
                        ) : (
                          <td key={orgId} className="border border-gray-300 p-2 text-left align-middle">
                            <DialogSwitch
                              refreshUp={refreshAction}
                              title="Please confirm:"
                              instructions={`Do you want to add access to team (${row.name})
                                                            from extension ${extensiondoc.name}
                                                            in ${orgId === PORTFOLIO_SCOPE_ORG ? PORTFOLIO_SCOPE_ORG_LABEL : org.name}?`}
                              path={`${import.meta.env.VITE_API_URL}/_auth/teams/${row.team_id}/tools/${extensionId}/orgs/${orgId}`}
                              method="POST"
                              label=""
                            />
                          </td>
                        )
                      )
                    ) : (
                      <td className="border border-gray-300 p-2 text-left align-middle text-xxs text-muted-foreground">
                        No orgs available (create at least one)
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td>
                    <div></div>
                  </td>
                  <td>Org 1c</td>
                  <td>Org 2c</td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}
