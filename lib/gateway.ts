import type { App, Pull } from "./dashboard";

async function ask<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`the dev gateway answered ${response.status}`);
  return response.json();
}

async function pullsOf(app: App): Promise<[string, Pull[]]> {
  try {
    const summary = await ask<{ pulls?: Pull[] }>(`/v1/apps/${encodeURIComponent(app.name)}/summary?weeks=1`);
    return [app.name, summary.pulls ?? []];
  } catch {
    return [app.name, []];
  }
}

export async function loadDashboard() {
  const [me, { apps }] = await Promise.all([
    ask<{ email: string; github?: string }>("/v1/me"),
    ask<{ apps: App[] }>("/v1/apps"),
  ]);
  const pulls = Object.fromEntries(await Promise.all(apps.map(pullsOf)));
  return { me, apps, pulls };
}
