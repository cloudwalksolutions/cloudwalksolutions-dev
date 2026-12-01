import { describe, expect, it } from "vitest";
import { countByTenant, dashboard, type App, type Pull } from "./dashboard";

const shop: App = {
  name: "shop",
  repo: "acme/shop",
  environments: [
    { name: "ci", namespace: "ci-shop" },
    { name: "prod", namespace: "prod-shop", url: "https://shop.example" },
    { name: "shop-12", namespace: "shop-12-shop", url: "https://shop-12.shop.dev" },
    { name: "stage", namespace: "stage-shop", url: "https://app.shop.dev" },
  ],
};

describe("dashboard", () => {
  it("lists each app's feature environments, leaving prod, stage and CI to their own tools", () => {
    const [app] = dashboard([shop], {});

    expect(app.previews).toEqual([{ name: "shop-12", url: "https://shop-12.shop.dev" }]);
  });

  it("links a feature environment to the pull request it was built from", () => {
    const pull = pullFor("shop-12", "ana");

    const [app] = dashboard([shop], { shop: [pull] });

    expect(app.previews[0].pull).toEqual(pull);
  });

  it("puts your own pull requests first", () => {
    const busy = { ...shop, environments: ["shop-3", "shop-7", "shop-9"].map(preview) };
    const pulls = { shop: [pullFor("shop-3", "ana"), pullFor("shop-7", "me"), pullFor("shop-9", "bo")] };

    const [app] = dashboard([busy], pulls, "me");

    expect(app.previews.map((p) => p.name)).toEqual(["shop-7", "shop-3", "shop-9"]);
  });

  it("claims nothing as yours when your GitHub login is unknown", () => {
    const mixed = { ...shop, environments: ["shop-3", "shop-5"].map(preview) };

    const [app] = dashboard([mixed], { shop: [pullFor("shop-3", "ana")] }, undefined);

    expect(app.previews.map((p) => p.name)).toEqual(["shop-3", "shop-5"]);
  });

  it("puts the apps you have a pull request up in first", () => {
    const blog = { name: "blog", environments: [] };
    const cart = { name: "cart", environments: [] };

    const apps = dashboard([blog, cart, shop], { shop: [pullFor("shop-12", "me")] }, "me");

    expect(apps.map((a) => a.name)).toEqual(["shop", "blog", "cart"]);
  });

  it("says which are websites, and leaves platform services out", () => {
    const site: App = { name: "site", kind: "website", environments: [] };
    const wiki: App = { name: "wiki", kind: "platform", environments: [] };

    const apps = dashboard([shop, site, wiki], {});

    expect(apps.map((a) => [a.name, a.kind])).toEqual([["shop", "app"], ["site", "website"]]);
  });
});

describe("countByTenant", () => {
  it("counts each tenant's apps, feature environments and open pull requests", () => {
    const pulls = { shop: [pullFor("shop-12", "ana"), pullFor("shop-13", "bo")] };
    const apps = dashboard([{ ...shop, tenant: "acme" }, { name: "blog", tenant: "bolt", environments: [] }], pulls);

    expect(countByTenant(apps, pulls)).toEqual([
      { tenant: "acme", apps: 1, previews: 1, pulls: 2 },
      { tenant: "bolt", apps: 1, previews: 0, pulls: 0 },
    ]);
  });

  it("is empty when every app you can see is one tenant's", () => {
    const apps = dashboard([{ ...shop, tenant: "acme" }, { name: "blog", tenant: "acme", environments: [] }], {});

    expect(countByTenant(apps, {})).toEqual([]);
  });
});

function preview(name: string) {
  return { name, namespace: `${name}-shop`, url: `https://${name}.shop.dev` };
}

function pullFor(environment: string, author: string): Pull {
  const number = Number(environment.split("-").pop());
  return {
    number,
    url: `https://github.com/acme/shop/pull/${number}`,
    title: `Change ${number}`,
    author,
    branch: `change-${number}`,
    draft: false,
    environment: `https://${environment}.shop.dev`,
    checks: [{ flow: "web-tests", status: "Succeeded", run: `web-tests-${number}` }],
  };
}
