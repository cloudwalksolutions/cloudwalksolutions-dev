export type Environment = { name: string; namespace: string; url?: string };

export type App = { name: string; repo?: string; kind?: Kind; environments: Environment[] };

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

export type AppView = { name: string; repo?: string; kind: Kind; previews: Preview[] };

const lasting = ["ci", "prod", "stage"];

export function dashboard(apps: App[], pulls: Record<string, Pull[]>, me?: string): AppView[] {
  const isMine = (preview: Preview) => !!me && preview.pull?.author === me;
  const hasMine = (app: AppView) => app.previews.some(isMine);
  const views = apps.filter((app) => app.kind !== "platform").map((app) => ({
    name: app.name,
    repo: app.repo,
    kind: app.kind ?? "app",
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
