"use client";

import { useEffect, useState } from "react";
import { dashboard, type AppView, type Preview } from "@/lib/dashboard";
import { loadDashboard } from "@/lib/gateway";
import styles from "./page.module.css";

type State = { apps: AppView[]; email: string } | { error: string } | null;

export default function Home() {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    const only = new URLSearchParams(window.location.search).get("app");
    loadDashboard()
      .then(({ me, apps, pulls }) => {
        const asked = only ? apps.filter((app) => app.name === only) : apps;
        setState({ apps: dashboard(asked, pulls, me.github), email: me.email });
      })
      .catch((error: Error) => setState({ error: error.message }));
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.brand}>CloudWalk Solutions</div>
      <h1 className={styles.title}>Your apps</h1>
      {state === null && <p className={styles.note}>Asking the dev gateway what is up…</p>}
      {state && "error" in state && (
        <p className={styles.note} data-testid="gateway-error">
          Could not list your apps: {state.error}.
        </p>
      )}
      {state && "apps" in state && (
        <>
          <p className={styles.note}>Signed in as {state.email}. Feature environments up now, with the pull request behind each.</p>
          <Section title="Applications" testId="apps" apps={state.apps.filter((app) => app.kind === "app")} />
          <Section title="Websites" testId="websites" apps={state.apps.filter((app) => app.kind === "website")} />
        </>
      )}
    </main>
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
        <p className={styles.note}>No feature environments up.</p>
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
