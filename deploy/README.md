# Ang Taga — deployment

## Ports

| Environment | Port  | Hostname                                  |
|-------------|-------|-------------------------------------------|
| Production  | 5007  | https://angtagapub.ctu-moalboal.online    |
| Development | 5107  | https://dev-angtagapub.ctu-moalboal.online |

Production runs as a systemd service. Development is ad-hoc via `pnpm dev`
(routed to the same parent domain so the shared SSO cookie reaches it).

## First-time setup

1. **Create the MySQL database** as user `root` (or whoever owns DB creation):

   ```sql
   CREATE DATABASE angtagapub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'angtagapub'@'127.0.0.1' IDENTIFIED BY '<your-password>';
   GRANT ALL ON angtagapub.* TO 'angtagapub'@'127.0.0.1';
   GRANT SELECT, INSERT, UPDATE, DELETE ON ctu_auth.* TO 'angtagapub'@'127.0.0.1';
   GRANT SELECT ON ctu_common.* TO 'angtagapub'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```

2. **Configure env files** — copy `.env.example` to `.env` (dev) and create
   `.env.production` (prod) with the same keys. The `BETTER_AUTH_SECRET` must
   match the secret used by `accounts`, `ctu-moalboal`, and the rest of the
   federated apps.

3. **Push schema and seed sections**:

   ```bash
   pnpm db:push
   pnpm db:seed
   ```

4. **Install the production systemd unit**:

   ```bash
   sudo cp deploy/angtagapub.service /etc/systemd/system/angtagapub.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now angtagapub
   sudo systemctl status angtagapub --no-pager
   ```

5. **Cloudflared ingress** — add two entries to `~/.cloudflared/config.yaml`
   (already done by the scaffold):

   ```yaml
     - hostname: angtagapub.ctu-moalboal.online
       service: http://localhost:5007
     - hostname: dev-angtagapub.ctu-moalboal.online
       service: http://localhost:5107
   ```

   Then reload cloudflared (note: the unit on this box is `cloudflared-jimcan`, not upstream `cloudflared`):

   ```bash
   sudo systemctl restart cloudflared-jimcan
   ```

6. **Cloudflare DNS** — add two CNAME records pointing at the tunnel.
   See the project root README or scaffolder notes for the exact tunnel ID.

## Day-to-day

- **Deploy**: `git pull && pnpm install && pnpm build && sudo systemctl restart angtagapub`
- **Dev**: `pnpm dev` then visit https://dev-angtagapub.ctu-moalboal.online
- **DB migrations**: `pnpm db:generate` to write a migration, `pnpm db:migrate` to apply
