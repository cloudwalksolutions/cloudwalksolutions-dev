export type Environment = { name: string; namespace: string; url?: string };

export type App = { name: string; repo?: string; kind?: Kind; tenant?: string; environments: Environment[] };

export type Check = { flow: string; status: string; run: string };

export type Pull = {
  number: number;
  url: string;
  title: string;
  author: string;
  branch: string;
  draft: boolean;
  environment?: string;
  checks: Check[];
};

export type Preview = { name: string; url: string; pull?: Pull };

export type Kind = "app" | "website" | "platform";

export type AppView = { name: string; repo?: string; kind: Kind; tenant?: string; previews: Preview[] };

const lasting = ["ci", "prod", "stage"];

export function dashboard(apps: App[], pulls: Record<string, Pull[]>, me?: string): AppView[] {
  const isMine = (preview: Preview) => !!me && preview.pull?.author === me;
  const hasMine = (app: AppView) => app.previews.some(isMine);
  const views = apps.filter((app) => app.kind !== "platform").map((app) => ({
    name: app.name,
    repo: app.repo,
    kind: app.kind ?? "app",
    tenant: app.tenant,
    previews: app.environments
      .filter((env) => env.url && !lasting.includes(env.name))
      .map((env) => ({
        name: env.name,
        url: env.url!,
        pull: (pulls[app.name] ?? []).find((pull) => pull.environment === env.url),
      }))
      .sort((a, b) => Number(isMine(b)) - Number(isMine(a))),
  }));
  return views.sort((a, b) => Number(hasMine(b)) - Number(hasMine(a)));
}

export type TenantCount = { tenant: string; apps: number; previews: number; pulls: number };

export function countByTenant(apps: AppView[], pulls: Record<string, Pull[]>): TenantCount[] {
  const byTenant = new Map<string, TenantCount>();
  for (const app of apps) {
    if (!app.tenant) continue;
    const row = byTenant.get(app.tenant) ?? { tenant: app.tenant, apps: 0, previews: 0, pulls: 0 };
    row.apps += 1;
    row.previews += app.previews.length;
    row.pulls += (pulls[app.name] ?? []).length;
    byTenant.set(app.tenant, row);
  }
  return byTenant.size > 1 ? [...byTenant.values()] : [];
}
