
❯sudo k3s kubectl -n apps exec deploy/vaultwarden -- printenv DOMAIN SIGNUPS_ALLOWED
^[[F[sudo] password for homeserver2:
Sorry, try again.
[sudo] password for homeserver2:
https://homeserver.tail73dbc9.ts.net
false
╭─ bash  @homeserver                                                                                   ~ 
14.629s ❯sudo k3s kubectl -n apps get pvc vaultwarden-data-pvc -o jsonpath='{.spec.storageClassName} {.spec.volumeName}{"\n"}'
sudo sqlite3 -readonly /var/lib/rancher/k3s/storage/*_apps_vaultwarden-data-pvc/db.sqlite3 'select email, created_at from users;'
local-path pvc-03197059-f2ad-4038-b37d-44a26971cfaf
sudo: sqlite3: command not found
╭─ bash  @homeserver                                                                                   ~ 
❯


sudo ls /var/lib/rancher/k3s/storage/ | grep vaultwarden
sudo python3 -c "import sqlite3,glob; p=glob.glob('/var/lib/rancher/k3s/storage/pvc-03197059-*/db.sqlite3')[0]; print(p); c=sqlite3.connect('file:'+p+'?mode=ro', uri=True); print('users:', c.execute('select count(*) from users').fetchone()[0])"