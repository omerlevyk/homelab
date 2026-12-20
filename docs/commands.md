sudo k3s kubectl -n apps rollout status deploy/vaultwarden

sudo k3s kubectl -n apps exec deploy/vaultwarden -- printenv SIGNUPS_ALLOWED



sudo k3s kubectl -n apps exec deploy/vaultwarden -- printenv SIGNUPS_ALLOWED

sudo python3 -c "import sqlite3; p='/var/lib/rancher/k3s/storage/pvc-03197059-f2ad-4038-b37d-44a26971cfaf_apps_vaultwarden-data-pvc/db.sqlite3'; c=sqlite3.connect('file:'+p+'?mode=ro', uri=True); print('users:', c.execute('select count(1) from users').fetchone()[0])"