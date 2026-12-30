# NGINX unprivileged image listens on 8080 and stores PID/temp files in /tmp.
# Designed for restricted OpenShift workloads; no root permissions needed.
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY dist/ /usr/share/nginx/html/
EXPOSE 8080
