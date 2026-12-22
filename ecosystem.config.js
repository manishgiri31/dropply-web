// /var/www/dropply/ecosystem.config.js
module.exports = {
  apps: [
    {
      name: "dropply",
      script: "npm",
      args: "start -- -p 3001",
      cwd: "/var/www/dropply",
      env: {
        NODE_ENV: "production",
        PORT: 3001,
        NODE_OPTIONS: "--max-old-space-size=1024",
      },
      max_memory_restart: "900M",
    },
  ],
};
