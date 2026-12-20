❯tailscale version
tailscale status --self --peers=false
tailscale status --json | grep -E '"DNSName"|"CertDomains"' | head -5
tailscale serve status
sudo k3s kubectl -n apps get deploy,svc,ingress vaultwarden
sudo k3s kubectl -n kube-system get svc traefik -o wide
sudo ss -ltnp | grep -E ':(80|443)\s'
sudo iptables -t nat -S | grep -E 'dport (80|443)' | head -20
curl -s -o /dev/null -w 'local-http-alive: %{http_code}\n' -H 'Host: homeserver.tail73dbc9.ts.net' http://127.0.0.1/alive
curl -svk https://homeserver.tail73dbc9.ts.net/alive 2>&1 | grep -E 'subject:|issuer:|^< HTTP'
1.104.7
  tailscale commit: fb3b9b2964ace04490fbd65d4f26a0eaf362131f
  long version: 1.104.7-tfb3b9b296-g0651cc45e
  other commit: 0651cc45e79e308b0b3b808f4b42e7f3a1a8c221
  go version: go1.27.4 (tailscale/go 1635316a95)
100.78.208.9  homeserver  omerlevyk@  linux  -
    "DNSName": "homeserver.tail73dbc9.ts.net.",
  "CertDomains": [
      "DNSName": "omer-minipc.tail73dbc9.ts.net.",
      "DNSName": "omarchy.tail73dbc9.ts.net.",
      "DNSName": "nitzans-iphone.tail73dbc9.ts.net.",
No serve config
NAME                          READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/vaultwarden   1/1     1            1           28h

NAME                  TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)   AGE
service/vaultwarden   ClusterIP   10.43.229.4   <none>        80/TCP    28h

NAME                                    CLASS     HOSTS                          ADDRESS         PORTS   AGE
ingress.networking.k8s.io/vaultwarden   traefik   homeserver.tail73dbc9.ts.net   192.168.1.101   80      28h
NAME      TYPE           CLUSTER-IP     EXTERNAL-IP                  PORT(S)                      AGE    SELECTOR
traefik   LoadBalancer   10.43.22.107   192.168.1.101,100.78.208.9   80:30398/TCP,443:30653/TCP   213d   app.kubernetes.io/instance=traefik-kube-system,app.kubernetes.io/name=traefik
-A CNI-DN-bbd3f0ed12317b814fe5c -s 10.42.0.0/24 -p tcp -m tcp --dport 80 -j CNI-HOSTPORT-SETMARK
-A CNI-DN-bbd3f0ed12317b814fe5c -s 127.0.0.1/32 -p tcp -m tcp --dport 80 -j CNI-HOSTPORT-SETMARK
-A CNI-DN-bbd3f0ed12317b814fe5c -p tcp -m tcp --dport 80 -j DNAT --to-destination 10.42.0.244:80
-A CNI-DN-bbd3f0ed12317b814fe5c -s 10.42.0.0/24 -p tcp -m tcp --dport 443 -j CNI-HOSTPORT-SETMARK
-A CNI-DN-bbd3f0ed12317b814fe5c -s 127.0.0.1/32 -p tcp -m tcp --dport 443 -j CNI-HOSTPORT-SETMARK
-A CNI-DN-bbd3f0ed12317b814fe5c -p tcp -m tcp --dport 443 -j DNAT --to-destination 10.42.0.244:443
-A KUBE-SERVICES -d 10.43.6.181/32 -p tcp -m comment --comment "kube-system/metrics-server:https cluster IP" -m tcp --dport 443 -j KUBE-SVC-Z4ANX4WAEWEBLCTM
-A KUBE-SERVICES -d 10.43.218.224/32 -p tcp -m comment --comment "obs/obs-kube-state-metrics:http cluster IP" -m tcp --dport 8080 -j KUBE-SVC-UADXFC7MH7YI2ZRA
-A KUBE-SERVICES -d 10.43.176.251/32 -p tcp -m comment --comment "apps/jellyfin:http cluster IP" -m tcp --dport 8096 -j KUBE-SVC-D767SOFFQN2N223O
-A KUBE-SERVICES -d 10.43.199.163/32 -p tcp -m comment --comment "infra/argocd-server:http cluster IP" -m tcp --dport 80 -j KUBE-SVC-IHEDLRCAWROLZQ7O
-A KUBE-SERVICES -d 10.43.53.222/32 -p tcp -m comment --comment "obs/obs-grafana:http-web cluster IP" -m tcp --dport 80 -j KUBE-SVC-QJUB6VNCB44RJT6T
-A KUBE-SERVICES -d 10.43.50.225/32 -p tcp -m comment --comment "obs/obs-kube-prometheus-stack-operator:https cluster IP" -m tcp --dport 443 -j KUBE-SVC-CEAPZZUV7NL3665V
-A KUBE-SERVICES -d 10.43.117.117/32 -p tcp -m comment --comment "infra/argocd-repo-server:tcp-repo-server cluster IP" -m tcp --dport 8081 -j KUBE-SVC-V2RFMJVEQZJTMVWO
-A KUBE-SERVICES -d 10.43.18.169/32 -p tcp -m comment --comment "obs/obs-kube-prometheus-stack-prometheus:reloader-web cluster IP" -m tcp --dport 8080 -j KUBE-SVC-RK7XLOB4G7JMSBQC
-A KUBE-SERVICES -d 10.43.201.36/32 -p tcp -m comment --comment "apps/cv:http cluster IP" -m tcp --dport 8080 -j KUBE-SVC-ZUPSLFK7T6AVMEK2
-A KUBE-SERVICES -d 10.43.0.1/32 -p tcp -m comment --comment "default/kubernetes:https cluster IP" -m tcp --dport 443 -j KUBE-SVC-NPX46M4PTMTKRN6Y
-A KUBE-SERVICES -d 10.43.22.107/32 -p tcp -m comment --comment "kube-system/traefik:web cluster IP" -m tcp --dport 80 -j KUBE-SVC-UQMCRMJZLI3FTLDP
-A KUBE-SERVICES -d 100.78.208.9/32 -p tcp -m comment --comment "kube-system/traefik:web external IP" -m tcp --dport 80 -j KUBE-EXT-UQMCRMJZLI3FTLDP
-A KUBE-SERVICES -d 192.168.1.101/32 -p tcp -m comment --comment "kube-system/traefik:web loadbalancer IP" -m tcp --dport 80 -j KUBE-EXT-UQMCRMJZLI3FTLDP
-A KUBE-SERVICES -d 10.43.36.85/32 -p tcp -m comment --comment "apps/qbittorrent:http cluster IP" -m tcp --dport 8080 -j KUBE-SVC-25Q7TJSM44NG4FHB
local-http-alive: 200
╭─ bash  @homeserver                                                                                   ~ 
❯



curl -sv https://homeserver.tail73dbc9.ts.net/alive 2>&1 | grep -E 'subject:|issuer:|verify|^< HTTP|Could not resolve|Failed'