# Push-only developer workflow (Luviab)

## What the developer does after the one-time setup

You do **not** run Docker, Docker Compose, Maven, npm, or deployment commands on your laptop for normal releases. Commit and push to the configured GitHub deployment branch (for example `main`):

```bash
git add .
git commit -m "Describe your change"
git push origin main
```

GitHub sends its configured push webhook to Jenkins. Jenkins checks out that exact commit and runs the repository `Jenkinsfile`.

## What Jenkins does automatically

1. Checks out the pushed commit.
2. Validates Docker and Docker Compose configuration on its deployment agent.
3. Starts a temporary isolated MySQL test container.
4. Runs the backend Maven tests against the temporary test database.
5. Builds the customer frontend, admin frontend, and Spring Boot backend Docker images.
6. Pauses at **Admin Approval**. A member of the configured Jenkins approver list must approve or abort.
7. If approved, runs Docker Compose to recreate/update the application containers and waits for their health checks.
8. If the build/tests fail, approval is never reached and deployment does not happen. If an admin aborts or the approval times out, deployment does not happen.

**Docker Compose is invoked by Jenkins from the Jenkinsfile.** The developer does not need to open a terminal and run `docker compose` for each push.

## One-time infrastructure setup (required once, not on every push)

A push cannot trigger Jenkins unless the Jenkins service and deployment machine have already been configured. An administrator/DevOps person must do this once:

- Provide a reachable Jenkins URL and a Jenkins Pipeline job connected to this GitHub repository and deployment branch.
- Install/enable Jenkins Pipeline, Git, and GitHub integration plugins.
- Configure a GitHub repository webhook to `https://YOUR-JENKINS-URL/github-webhook/` for push events. Jenkins must be reachable from GitHub over HTTPS.
- Ensure the Jenkins deployment agent is the **same Docker host** where the application should run, and has Git, Docker Engine, Docker Compose v2, and permission to use the Docker daemon.
- Create `/etc/luviab/production.env` on that deployment host using `.env.example` as a guide. Fill in real production database passwords, JWT secret, and any integrations used by the application. Restrict file permissions (for example `chmod 600`). Never commit this file to Git.
- Configure the Jenkins approval submitter/group in the `Admin Approval` stage of `Jenkinsfile` (currently `luviab-admins`) to match the actual Jenkins users/groups.
- Configure repository credentials in Jenkins if the GitHub repository is private.

After this one-time setup, the normal developer release flow is only `git push`. Secrets, server access, the webhook, and the approval permissions are infrastructure prerequisites; they cannot safely be guessed or created just by adding files to a ZIP.

## Deployment behavior

- A failed test or Docker image build stops the pipeline before approval/deployment.
- Admin **Abort** or approval timeout prevents deployment.
- Admin **Approve** allows Jenkins to run `docker compose up -d --remove-orphans` and check container health.
- MySQL data and uploaded files use named Docker volumes and are not removed by normal deployment.
- This pipeline builds and starts services; provider-dependent flows such as Google OAuth, Razorpay, email, Groq, and Pinecone still require valid credentials and a configured production domain. A healthy container is not proof that every external integration/login flow works.
