sudo k3s kubectl -n apps exec deploy/vaultwarden -- printenv DOMAIN SIGNUPS_ALLOWED

sudo k3s kubectl -n apps get pvc vaultwarden-data-pvc -o jsonpath='{.spec.storageClassName} {.spec.volumeName}{"\n"}'
sudo sqlite3 -readonly /var/lib/rancher/k3s/storage/*_apps_vaultwarden-data-pvc/db.sqlite3 'select email, created_at from users;'