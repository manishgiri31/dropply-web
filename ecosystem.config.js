module.exports = {
  apps: [
    {
      name: "dropply-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000 -H 127.0.0.1",
      cwd: "/var/www/dropply-web",
      instances: 2,
      exec_mode: "cluster",
      node_args: "--max-old-space-size=384",
      max_memory_restart: "450M",
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      error_file: "/var/log/pm2/dropply-web-error.log",
      out_file: "/var/log/pm2/dropply-web-out.log",
      merge_logs: true,
      time: true,
    },
  ],
};
