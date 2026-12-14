# tableserver
A database server for table games like mahjong

## Deploying to cPanel from GitHub

The workflow in `.github/workflows/deploy.yml` builds the app and uploads it over SSH. It runs only when started by hand (Actions tab, "Run workflow") or when a tag such as `v1.2` is pushed.

One-time setup, in the repo's Settings, Secrets and variables, Actions:
`CPANEL_HOST`, `CPANEL_USER`, `CPANEL_PORT`, `CPANEL_APP_DIR` (for example `/home/<cpanel user>/gametable.mendra.ai`) and `CPANEL_SSH_KEY` (a private key made for deploys only; add its public half in cPanel, SSH Access, Manage Keys, and authorize it). Never put these values in the repo. The MySQL password stays in the cPanel Node.js environment variables.
