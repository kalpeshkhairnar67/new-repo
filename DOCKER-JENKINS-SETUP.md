# Important: you do not run Compose on every code change

The `Jenkinsfile` runs Docker Compose automatically after a GitHub push and admin approval. For the normal developer workflow, push code to the configured branch; see [PUSH-ONLY-CICD.md](PUSH-ONLY-CICD.md). The setup steps below are one-time Jenkins/deployment-server configuration, not commands to repeat for every release.

---

# Luviab Docker + Jenkins CI/CD

This repository contains three deployable application services:

- `frontend/Luviab`: customer React/Vite website
- `admin`: React/Vite admin panel
- `backend`: Java 21 / Spring Boot API
- `mysql`: MySQL 8.4 database (persistent Docker volume)

## 1. Local Docker run

1. Install Docker Engine/Desktop with the Docker Compose v2 plugin.
2. Copy `.env.example` to `.env` for local Docker runs.
3. Set unique strong values for `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET`.
   Generate a JWT secret with `openssl rand -base64 48`.
4. Run from the repository root:

   ```bash
   docker compose config
   docker compose up -d --build
   docker compose ps
   docker compose logs -f backend
   ```

5. Open the customer site at `http://localhost` and the admin panel at `http://localhost:8081`.

The two Nginx containers proxy `/api`, `/uploads`, and `/ws` to the backend container. Browser requests use the same host as the website; they must not point to `localhost:8080` from the user's browser. Uploads and MySQL data persist in named Docker volumes.

## 2. Jenkins requirements

The Jenkins agent that runs this pipeline must have:

- Git
- Docker Engine and Docker Compose v2
- Permission to run Docker commands (Docker socket access)
- Java 21 is not required on the agent because Maven runs through the checked-in Maven Wrapper; the wrapper still needs network access on its first run.
- Jenkins Pipeline, Git and GitHub integration support

**Security:** membership in the Docker group is effectively root-level access. Use a dedicated trusted deployment agent; do not expose this agent to untrusted pull-request jobs.

## 3. Configure Jenkins

1. Create a Jenkins Pipeline or Multibranch Pipeline job connected to this GitHub repository.
2. Set the repository branch to the branch you want to deploy (for example `main`).
3. On the Jenkins deployment agent, create `/etc/luviab/production.env` from `.env.example` and fill in production secrets. The pipeline reads this file outside the Git workspace. Set owner/permissions so only the Jenkins service account and administrators can read it (for example `chmod 600`). Never commit it.
4. Create the Jenkins authorization group/user name `luviab-admins`, or change the `submitter` value in `Jenkinsfile` to your real Jenkins admin user/group names.
5. Enable GitHub webhook trigger for the job. In GitHub repository Settings → Webhooks, add `https://YOUR-JENKINS-URL/github-webhook/`, choose `application/json`, and enable push events. Ensure Jenkins is reachable from GitHub over HTTPS.
6. Configure GitHub credentials in Jenkins if the repository is private. Use the Jenkins SCM credential configuration; do not put tokens in the Jenkinsfile.
7. Run the job once manually to verify permissions and the `.env` file.

Pipeline sequence:

`GitHub push → Checkout → Compose config validation → Start isolated temporary MySQL test database → Maven tests → Build all Docker images → Admin approval → Compose deployment → Container health checks`

The approval stage waits up to 30 minutes. Only the configured submitter can approve. Aborting or timing out prevents the deployment stage.

## 4. Important application configuration notes

- MySQL is reachable by the backend at hostname `mysql` inside the Compose network; do not use `localhost` in `DB_URL` from inside the backend container.
- Flyway runs when Spring Boot starts. Back up the database before production schema changes. Jenkins tests use a separate temporary MySQL service on port 3307; they do not run against production data.
- `APP_DEMO_MODE` must remain `false` in production.
- Configure Google OAuth's authorized JavaScript origins and redirect settings for the real public domain. `GOOGLE_CLIENT_ID` is injected at frontend build time and backend runtime.
- Configure Razorpay, SMTP, Groq, Pinecone and Cloudflare values only when those integrations are enabled/used.
- Set `APP_SUPPORT_WEBSOCKET_ALLOWED_ORIGINS` to the comma-separated browser origins used by your public customer/admin domains. Set `APP_ADMIN_PANEL_URL` to the public admin URL for email links.
- Set `FRONTEND_PORT` and `ADMIN_PORT` to ports allowed by your firewall. Put TLS/HTTPS in front of the services using a reverse proxy or load balancer for production.
- The current app contains demo/static admin credentials in its frontend source. This Docker setup does not make those credentials secure. Remove the demo login or implement server-side authentication before exposing the admin panel publicly.
- Several product/admin assets were hardcoded to `http://localhost:8080`; these were changed to same-origin URLs so they can work behind the Nginx proxy in Docker.

## 5. Useful commands

```bash
docker compose ps
docker compose logs -f backend
docker compose logs -f mysql
docker compose restart backend
docker compose down                 # keeps named volumes
docker compose down -v              # DELETES database and upload volumes; destructive
```

## 6. What this pipeline does not claim

A successful image build and container health check verifies that images build and services start. It does not prove that external OAuth, payment, email, chatbot providers, production credentials, or every business workflow work. Add dedicated integration/e2e tests with a safe test database and test credentials before treating those workflows as release gates.
