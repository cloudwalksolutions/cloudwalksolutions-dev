const apps = {
  apps: [
    {
      name: "blog",
      repo: "bolt/blog",
      kind: "website",
      tenant: "bolt",
      environments: [{ name: "prod", namespace: "prod-blog", url: "https://blog.example" }],
    },
    {
      name: "shop",
      repo: "acme/shop",
      tenant: "acme",
      environments: [
        { name: "prod", namespace: "prod-shop", url: "https://shop.example" },
        { name: "shop-12", namespace: "shop-12-shop", url: "https://shop-12.shop.dev" },
      ],
    },
  ],
};

const shopSummary = {
  pulls: [
    {
      number: 12,
      url: "https://github.com/acme/shop/pull/12",
      title: "Faster checkout",
      author: "ana",
      branch: "faster-checkout",
      draft: false,
      environment: "https://shop-12.shop.dev",
      checks: [{ flow: "web-tests", status: "Succeeded", run: "web-tests-abc" }],
    },
  ],
};

describe("the developer dashboard", () => {
  beforeEach(() => {
    cy.intercept("GET", "/v1/me", { email: "ana@acme.dev", github: "ana" });
    cy.intercept("GET", "/v1/apps", apps);
    cy.intercept("GET", "/v1/apps/shop/summary*", shopSummary);
    cy.intercept("GET", "/v1/apps/blog/summary*", { pulls: [] });
  });

  it("links each feature environment and the pull request it was built from", () => {
    cy.visit("/");

    cy.get('[data-testid="preview-shop-12"]').within(() => {
      cy.get('[data-testid="preview-link"]').should("have.attr", "href", "https://shop-12.shop.dev");
      cy.get('[data-testid="pull-link"]').should("have.attr", "href", "https://github.com/acme/shop/pull/12");
    });
  });

  it("lists websites in their own section, below the apps", () => {
    cy.visit("/");

    cy.get('[data-testid="apps"] [data-testid="app-shop"]').should("exist");
    cy.get('[data-testid="websites"] [data-testid="app-blog"]').should("exist");
    cy.get('[data-testid="apps"] ~ [data-testid="websites"]').should("exist");
  });

  it("sums up each tenant's feature environments and open pull requests when you can see several", () => {
    cy.visit("/");

    cy.get('[data-testid="tenant-acme"]').within(() => {
      cy.get('[data-testid="tenant-previews"]').should("have.text", "1");
      cy.get('[data-testid="tenant-pulls"]').should("have.text", "1");
    });
    cy.get('[data-testid="tenant-bolt"]').should("exist");
  });

  it("shows only the app a link asks for", () => {
    cy.visit("/?app=shop");

    cy.get('[data-testid="app-shop"]').should("exist");
    cy.get('[data-testid="app-blog"]').should("not.exist");
  });

  it("says why when the dev gateway turns you away", () => {
    cy.intercept("GET", "/v1/apps", { statusCode: 403, body: { error: "forbidden" } });

    cy.visit("/");

    cy.get('[data-testid="gateway-error"]').should("contain", "403");
  });
});
