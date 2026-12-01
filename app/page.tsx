"use client";

import { useEffect, useState } from "react";
import { countByTenant, dashboard, type AppView, type Preview, type TenantCount } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/gateway";
import styles from "./page.module.css";

type State = { apps: AppView[]; tenants: TenantCount[]; email: string } | { error: string } | null;

export default function Home() {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    const only = new URLSearchParams(window.location.search).get("app");
    loadDashboard()
      .then(({ me, apps, pulls }) => {
        const asked = only ? apps.filter((app) => app.name === only) : apps;
        const views = dashboard(asked, pulls, me.github);
        setState({ apps: views, tenants: countByTenant(views, pulls), email: me.email });
      })
      .catch((error: Error) => setState({ error: error.message }));
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.brand}>CloudWalk Solutions</div>
      <h1 className={styles.title}>Your apps</h1>
      {state === null && <p className={styles.note}>Loading…</p>}
      {state && "error" in state && (
        <p className={styles.note} data-testid="gateway-error">
          Could not list your apps: {state.error}.
        </p>
      )}
      {state && "apps" in state && (
        <>
          <p className={styles.note}>Signed in as {state.email}</p>
          <TenantCounts tenants={state.tenants} />
          <Section title="Applications" testId="apps" apps={state.apps.filter((app) => app.kind === "app")} />
          <Section title="Websites" testId="websites" apps={state.apps.filter((app) => app.kind === "website")} />
        </>
      )}
    </main>
  );
}

function TenantCounts({ tenants }: { tenants: TenantCount[] }) {
  if (tenants.length === 0) return null;
  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>Tenants</h2>
      <table className={styles.tenantCounts}>
        <thead>
          <tr>
            <th>Tenant</th>
            <th>Apps</th>
            <th>Feature environments</th>
            <th>Open pull requests</th>
          </tr>
        </thead>
        <tbody>
          {tenants.map((row) => (
            <tr key={row.tenant} data-testid={`tenant-${row.tenant}`}>
              <td>{row.tenant}</td>
              <td>{row.apps}</td>
              <td data-testid="tenant-previews">{row.previews}</td>
              <td data-testid="tenant-pulls">{row.pulls}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, testId, apps }: { title: string; testId: string; apps: AppView[] }) {
  if (apps.length === 0) return null;
  return (
    <div className={styles.section} data-testid={testId}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {apps.map((app) => (
        <AppCard key={app.name} app={app} />
      ))}
    </div>
  );
}

function AppCard({ app }: { app: AppView }) {
  return (
    <section className={styles.app} data-testid={`app-${app.name}`}>
      <h2 className={styles.appName}>
        {app.repo ? <a href={`https://github.com/${app.repo}`}>{app.name}</a> : app.name}
      </h2>
      {app.previews.length === 0 ? (
        <p className={styles.note}>No feature environments</p>
      ) : (
        <ul className={styles.previews}>
          {app.previews.map((preview) => (
            <PreviewRow key={preview.name} preview={preview} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PreviewRow({ preview }: { preview: Preview }) {
  const { pull } = preview;
  return (
    <li className={styles.preview} data-testid={`preview-${preview.name}`}>
      <a className={styles.environment} href={preview.url} data-testid="preview-link">
        {preview.name}
      </a>
      {pull && (
        <a className={styles.pull} href={pull.url} data-testid="pull-link">
          <span className={styles.number}>#{pull.number}</span> {pull.title}
          <span className={styles.author}> · {pull.author}</span>
        </a>
      )}
    </li>
  );
}
