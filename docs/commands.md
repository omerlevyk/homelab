sudo ls /var/lib/rancher/k3s/storage/ | grep vaultwarden
pvc-03197059-f2ad-4038-b37d-44a26971cfaf_apps_vaultwarden-data-pvc
╭─ bash  @homeserver                                                                                   ~ 
❯sudo python3 -c "import sqlite3,glob; p=glob.glob('/var/lib/rancher/k3s/storage/pvc-03197059-/db.sqlite3')[0]; print(p); c=sqlite3.connect('file:'+p+'?mode=ro', uri=True); print('users:', c.execute('select count() from users').fetchone()[0])"
Traceback (most recent call last):
  File "<string>", line 1, in <module>
IndexError: list index out of range
╭─ bash  @homeserver                                                                                   ~ 
166ms ❯


sudo python3 -c "import sqlite3; p='/var/lib/rancher/k3s/storage/pvc-03197059-f2ad-4038-b37d-44a26971cfaf_apps_vaultwarden-data-pvc/db.sqlite3'; c=sqlite3.connect('file:'+p+'?mode=ro', uri=True); print('users:', c.execute('select count(1) from users').fetchone()[0])"


sudo ls -la /var/lib/rancher/k3s/storage/pvc-03197059-f2ad-4038-b37d-44a26971cfaf_apps_vaultwarden-data-pvc/