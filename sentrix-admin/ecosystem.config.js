module.exports = {
  apps: [
    {
      name: "somme",
      cwd: "/var/www/somme",
      script: "start-with-env.sh",
      interpreter: "/bin/bash",
      autorestart: true,
      restart_delay: 5000,
      max_restarts: 5,
      instances: 1,
      kill_timeout: 10000,
      env: { NODE_ENV: "production" }
    }
  ]
}
