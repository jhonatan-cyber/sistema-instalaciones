module.exports = {
  ci: {
    collect: {


      startServerCommand: "bun run start",
      startServerUrl: "http://localhost:5001",
      url: [
        "http://localhost:5001/",
        "http://localhost:5001/catalog",
        "http://localhost:5001/categories",
      ],
      numberOfRuns: 3,
      settings: {
        preset: "desktop",


        onlyCategories: ["performance", "accessibility", "best-practices", "seo", "pwa"],
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.8 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "categories:pwa": ["warn", { minScore: 0.8 }],
      },
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
}
