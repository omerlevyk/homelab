3.338s ❯for h in argocd grafana www homepage jellyfin doesnotexist; do
> echo "== $h: (resolvectlquery"h.omerlevy03.com" 2>&1 | head -1)"
> curl -sI --max-time 10 "https://$h.omerlevy03.com" | grep -iE '^HTTP|^location'
> done
== argocd: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 200 
== grafana: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 404 
== www: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 200 
== homepage: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 200 
== jellyfin: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 302 
location: web/
== doesnotexist: (resolvectlqueryh.omerlevy03.com 2>&1 | head -1)
HTTP/2 404 
╭─ bash  @homeserver                                                                                                     ~ 
382ms ❯