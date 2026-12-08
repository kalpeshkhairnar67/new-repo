pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    environment {
        COMPOSE_PROJECT_NAME = 'luviab'
        COMPOSE_ENV_FILES = '/etc/luviab/production.env'
        IMAGE_TAG = "${BUILD_NUMBER}"
    }

    triggers {
        // Configure the GitHub webhook to call: https://JENKINS_URL/github-webhook/
        githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'git rev-parse --short HEAD'
            }
        }

        stage('Validate Docker Compose') {
            steps {
                sh '''
                    docker --version
                    docker compose version
                    test -f /etc/luviab/production.env || (echo "Missing /etc/luviab/production.env on the Jenkins deployment agent." && exit 1)
                    docker compose config -q
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                sh '''
                    docker compose --profile test up -d mysql-test
                    for attempt in $(seq 1 30); do
                      TEST_DB_STATUS=$(docker compose --profile test ps -q mysql-test | xargs -r docker inspect --format='{{.State.Health.Status}}' 2>/dev/null || true)
                      if [ "$TEST_DB_STATUS" = healthy ]; then break; fi
                      sleep 5
                    done
                    [ "$TEST_DB_STATUS" = healthy ] || (docker compose --profile test logs mysql-test && echo "CI MySQL did not become healthy" && exit 1)
                    cd backend
                    chmod +x mvnw
                    DB_URL='jdbc:mysql://127.0.0.1:3307/luviab_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata' \
                    DB_USERNAME='luviab_test' \
                    DB_PASSWORD='ci-test-password-not-for-production' \
                    JWT_SECRET='MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=' \
                    JWT_EXPIRATION_MS='86400000' \
                    RAZORPAY_BASE_URL='https://api.razorpay.com/v1' \
                    ./mvnw -B test
                '''
            }
            post {
                always {
                    junit allowEmptyResults: true, testResults: 'backend/target/surefire-reports/*.xml'
                    sh 'docker compose --profile test rm -sf mysql-test || true'
                }
            }
        }

        stage('Build and Verify Docker Images') {
            steps {
                sh '''
                    docker compose build --pull
                    docker image inspect luviab-backend:${IMAGE_TAG} >/dev/null
                    docker image inspect luviab-frontend:${IMAGE_TAG} >/dev/null
                    docker image inspect luviab-admin:${IMAGE_TAG} >/dev/null
                '''
            }
        }

        stage('Admin Approval') {
            steps {
                timeout(time: 30, unit: 'MINUTES') {
                    input message: "Approve deployment of Luviab build ${BUILD_NUMBER} (${GIT_COMMIT})?", ok: 'Approve and Deploy', submitter: 'luviab-admins', submitterParameter: 'APPROVED_BY'
                }
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    docker compose up -d --remove-orphans
                    echo "Waiting for application containers to become healthy..."
                    for attempt in $(seq 1 30); do
                      FRONTEND_STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$(docker compose ps -q frontend)" 2>/dev/null || true)
                      ADMIN_STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$(docker compose ps -q admin)" 2>/dev/null || true)
                      BACKEND_STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$(docker compose ps -q backend)" 2>/dev/null || true)
                      if [ "$FRONTEND_STATUS" = healthy ] && [ "$ADMIN_STATUS" = healthy ] && [ "$BACKEND_STATUS" = healthy ]; then
                        echo "All application containers are healthy."
                        exit 0
                      fi
                      sleep 10
                    done
                    docker compose ps
                    docker compose logs --tail=150 backend frontend admin
                    echo "Deployment health check timed out."
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo 'Luviab CI/CD completed successfully.'
        }
        aborted {
            echo 'Deployment was aborted or approval timed out. No deployment was performed.'
        }
        failure {
            sh 'docker compose ps || true'
            echo 'Pipeline failed. Review the failed stage and Jenkins console log.'
        }
        always {
            echo "Build ${BUILD_NUMBER} finished with status: ${currentBuild.currentResult}"
        }
    }
}
