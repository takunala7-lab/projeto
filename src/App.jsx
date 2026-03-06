import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════
//  NEXUS CIOC v3 — Mapa Satélite Real · LLMs Gratuitos · 70+ APIs OSINT
// ═══════════════════════════════════════════════════════════════════════

// ── LLM PROVIDERS ────────────────────────────────────────────────────────
const LLM_PROVIDERS = {
  groq:       { name:"Groq",         color:"#f59e0b", speed:"Ultra-rápido", keyUrl:"https://console.groq.com/keys",                    url:"https://api.groq.com/openai/v1/chat/completions",       models:[{id:"llama-3.3-70b-versatile",lb:"Llama 3.3 70B ★",ctx:"128k",free:true},{id:"llama-3.1-8b-instant",lb:"Llama 3.1 8B",ctx:"128k",free:true},{id:"mixtral-8x7b-32768",lb:"Mixtral 8x7B",ctx:"32k",free:true},{id:"gemma2-9b-it",lb:"Gemma 2 9B",ctx:"8k",free:true}] },
  openrouter: { name:"OpenRouter",   color:"#00ff9d", speed:"Variável",     keyUrl:"https://openrouter.ai/keys",                       url:"https://openrouter.ai/api/v1/chat/completions",         models:[{id:"meta-llama/llama-3.3-70b-instruct:free",lb:"Llama 3.3 70B [FREE] ★",ctx:"128k",free:true},{id:"mistralai/mistral-7b-instruct:free",lb:"Mistral 7B [FREE]",ctx:"32k",free:true},{id:"google/gemma-2-9b-it:free",lb:"Gemma 2 9B [FREE]",ctx:"8k",free:true},{id:"deepseek/deepseek-chat:free",lb:"DeepSeek V3 [FREE]",ctx:"64k",free:true},{id:"qwen/qwen-2.5-72b-instruct:free",lb:"Qwen 2.5 72B [FREE]",ctx:"32k",free:true},{id:"microsoft/phi-3-medium-128k-instruct:free",lb:"Phi-3 Medium [FREE]",ctx:"128k",free:true}] },
  together:   { name:"Together AI",  color:"#00d4ff", speed:"Rápido",       keyUrl:"https://api.together.xyz/settings/api-keys",        url:"https://api.together.xyz/v1/chat/completions",          models:[{id:"meta-llama/Llama-3.3-70B-Instruct-Turbo",lb:"Llama 3.3 70B Turbo ★",ctx:"128k",free:true},{id:"mistralai/Mixtral-8x22B-Instruct-v0.1",lb:"Mixtral 8x22B",ctx:"65k",free:true},{id:"Qwen/Qwen2.5-72B-Instruct-Turbo",lb:"Qwen 2.5 72B",ctx:"32k",free:true}] },
  ollama:     { name:"Ollama Local", color:"#a78bfa", speed:"Local GPU",    keyUrl:"https://ollama.ai",                                url:"",                                                      models:[{id:"llama3.3:latest",lb:"Llama 3.3 (local) ★",ctx:"128k",free:true},{id:"llama3.2:latest",lb:"Llama 3.2 (local)",ctx:"128k",free:true},{id:"mistral:latest",lb:"Mistral 7B (local)",ctx:"32k",free:true},{id:"deepseek-r1:latest",lb:"DeepSeek R1 (local)",ctx:"64k",free:true},{id:"qwen2.5:72b",lb:"Qwen 2.5 72B (local)",ctx:"32k",free:true},{id:"gemma2:9b",lb:"Gemma 2 9B (local)",ctx:"8k",free:true}] },
  mistral:    { name:"Mistral AI",   color:"#f97316", speed:"Rápido",       keyUrl:"https://console.mistral.ai/api-keys/",              url:"https://api.mistral.ai/v1/chat/completions",            models:[{id:"open-mistral-7b",lb:"Open Mistral 7B",ctx:"32k",free:true},{id:"open-mixtral-8x7b",lb:"Open Mixtral 8x7B",ctx:"32k",free:true}] },
  cohere:     { name:"Cohere",       color:"#06b6d4", speed:"Rápido",       keyUrl:"https://dashboard.cohere.com/api-keys",             url:"https://api.cohere.ai/v1/chat",                         models:[{id:"command-r",lb:"Command R (trial)",ctx:"128k",free:true},{id:"command",lb:"Command (trial)",ctx:"4k",free:true}] },
};

// ── OSINT APIS ────────────────────────────────────────────────────────────
const OSINT_APIS = [
  { name:"ip-api.com",         cat:"IP/Geo",        noKey:true,  url:"http://ip-api.com/json/{ip}?fields=66846719",               desc:"GeoIP completo, ASN, proxy, sem key, 45/min" },
  { name:"ipwhois.io",         cat:"IP/Geo",        noKey:true,  url:"https://ipwhois.io/json/{ip}",                              desc:"ASN, país, org, timezone, sem key" },
  { name:"ipapi.co",           cat:"IP/Geo",        noKey:true,  url:"https://ipapi.co/{ip}/json/",                               desc:"1000/dia sem key" },
  { name:"ip.sb",              cat:"IP/Geo",        noKey:true,  url:"https://api.ip.sb/geoip/{ip}",                              desc:"Sem limite, sem key" },
  { name:"Shodan InternetDB",  cat:"IP/Infra",      noKey:true,  url:"https://internetdb.shodan.io/{ip}",                         desc:"Portas + CVEs básico, sem key" },
  { name:"BGPView",            cat:"BGP/ASN",       noKey:true,  url:"https://api.bgpview.io/ip/{ip}",                            desc:"ASN, prefixos BGP, sem key" },
  { name:"RDAP ARIN",          cat:"WHOIS/RDAP",    noKey:true,  url:"https://rdap.arin.net/registry/ip/{ip}",                    desc:"RDAP oficial, sem key" },
  { name:"RIPEstat",           cat:"BGP/ASN",       noKey:true,  url:"https://stat.ripe.net/data/prefix-overview/data.json",      desc:"Dados RIPE oficiais, sem key" },
  { name:"crt.sh",             cat:"SSL/Certs",     noKey:true,  url:"https://crt.sh/?q={domain}&output=json",                    desc:"Histórico certificados SSL, sem key" },
  { name:"HackerTarget Hosts", cat:"DNS/Subdoms",   noKey:true,  url:"https://api.hackertarget.com/hostsearch/?q={domain}",       desc:"Subdomínios, 50/dia sem key" },
  { name:"HackerTarget DNS",   cat:"DNS/Subdoms",   noKey:true,  url:"https://api.hackertarget.com/dnslookup/?q={domain}",        desc:"DNS lookup sem key" },
  { name:"HackerTarget RevIP", cat:"Reverse IP",    noKey:true,  url:"https://api.hackertarget.com/reverseiplookup/?q={ip}",      desc:"Domínios no mesmo IP, sem key" },
  { name:"HackerTarget Shodan",cat:"IP/Infra",      noKey:true,  url:"https://api.hackertarget.com/shodan/?q={ip}",               desc:"Shodan básico sem key" },
  { name:"ThreatFox",          cat:"IOCs/Threat",   noKey:true,  url:"https://threatfox-api.abuse.ch/api/v1/",                    desc:"IOCs em tempo real, sem key" },
  { name:"MalwareBazaar",      cat:"Malware",       noKey:true,  url:"https://mb-api.abuse.ch/api/v1/",                           desc:"Amostras de malware, sem key" },
  { name:"URLHaus",            cat:"URLs Maliciosas",noKey:true, url:"https://urlhaus-api.abuse.ch/v1/url/",                      desc:"URLs maliciosas, sem key" },
  { name:"Feodo Tracker",      cat:"Botnet C2",     noKey:true,  url:"https://feodotracker.abuse.ch/downloads/ipblocklist.json",  desc:"C2 IPs botnet Feodo, sem key" },
  { name:"Tor Exit Nodes",     cat:"Anonimato",     noKey:true,  url:"https://check.torproject.org/torbulkexitlist",              desc:"Lista nós Tor, sem key" },
  { name:"OpenPhish",          cat:"Phishing",      noKey:true,  url:"https://openphish.com/feed.txt",                            desc:"Feed phishing público" },
  { name:"OpenSky Network",    cat:"Aviação",       noKey:true,  url:"https://opensky-network.org/api/states/all",                desc:"Aviões em tempo real, sem key" },
  { name:"ADSB.fi",            cat:"Aviação",       noKey:true,  url:"https://api.adsb.fi/v1/aircraft",                           desc:"ADS-B tempo real, sem key" },
  { name:"GitHub API",         cat:"Social/OSINT",  noKey:true,  url:"https://api.github.com/users/{username}",                   desc:"60/hora sem key, perfis" },
  { name:"Keybase",            cat:"Identidade",    noKey:true,  url:"https://keybase.io/_/api/1.0/user/lookup.json",             desc:"Verificação criptográfica" },
  { name:"EmailRep.io",        cat:"Email",         noKey:true,  url:"https://emailrep.io/{email}",                               desc:"Reputação email, 10/dia sem key" },
  { name:"BrasilAPI CNPJ",     cat:"CNPJ/BR",       noKey:true,  url:"https://brasilapi.com.br/api/cnpj/v1/{cnpj}",               desc:"Receita Federal BR, sem key" },
  { name:"ReceitaWS CNPJ",     cat:"CNPJ/BR",       noKey:true,  url:"https://receitaws.com.br/v1/cnpj/{cnpj}",                   desc:"Receita Federal, sem key" },
  { name:"ViaCEP",             cat:"CEP/BR",        noKey:true,  url:"https://viacep.com.br/ws/{cep}/json/",                      desc:"CEP BR, sem key" },
  { name:"BrasilAPI CEP",      cat:"CEP/BR",        noKey:true,  url:"https://brasilapi.com.br/api/cep/v2/{cep}",                 desc:"CEP BR, sem key" },
  { name:"Wayback CDX",        cat:"Histórico Web", noKey:true,  url:"http://web.archive.org/cdx/search/cdx?url={url}&output=json",desc:"Internet Archive histórico" },
  { name:"NVD NIST",           cat:"CVEs/Vulns",    noKey:true,  url:"https://services.nvd.nist.gov/rest/json/cves/2.0",          desc:"CVEs oficial NIST, sem key" },
  { name:"OSV.dev",            cat:"CVEs OSS",      noKey:true,  url:"https://api.osv.dev/v1/query",                              desc:"Vulns open source, sem key" },
  { name:"Blockchain.info",    cat:"Blockchain",    noKey:true,  url:"https://blockchain.info/rawaddr/{address}",                 desc:"Endereços BTC, sem key" },
  { name:"CoinGecko",          cat:"Cripto",        noKey:true,  url:"https://api.coingecko.com/api/v3/simple/price",             desc:"Preços cripto, sem key" },
  { name:"Nominatim OSM",      cat:"Geocoding",     noKey:true,  url:"https://nominatim.openstreetmap.org/search?q={q}&format=json",desc:"Geocoding OSM, sem key" },
  { name:"Psbdmp Pastes",      cat:"Pastes/Leaks",  noKey:true,  url:"https://psbdmp.ws/api/v3/search/{query}",                   desc:"Busca pastes públicos" },
  { name:"Gravatar",           cat:"Identidade",    noKey:true,  url:"https://www.gravatar.com/{hash}.json",                      desc:"Perfil por email hash" },
  { name:"Spamhaus DROP",      cat:"Blocklist",     noKey:true,  url:"https://www.spamhaus.org/drop/drop.txt",                    desc:"Lista DROP pública" },
  { name:"VirusTotal",         cat:"Malware/Threat",noKey:false, url:"https://www.virustotal.com/api/v3/",                        desc:"500 req/dia grátis" },
  { name:"AbuseIPDB",          cat:"IP Reputation", noKey:false, url:"https://api.abuseipdb.com/api/v2/check",                    desc:"1000 req/dia grátis" },
  { name:"Shodan",             cat:"IoT/Infra",     noKey:false, url:"https://api.shodan.io/shodan/host/{ip}",                    desc:"100 queries/mês grátis" },
  { name:"GreyNoise",          cat:"IP Reputation", noKey:false, url:"https://api.greynoise.io/v3/community/{ip}",                desc:"Community tier grátis" },
  { name:"SecurityTrails",     cat:"DNS/WHOIS",     noKey:false, url:"https://api.securitytrails.com/v1/domain/{domain}",         desc:"50/mês grátis" },
  { name:"AlienVault OTX",     cat:"Threat Intel",  noKey:false, url:"https://otx.alienvault.com/api/v1/indicators/",             desc:"Grátis com conta" },
  { name:"URLScan.io",         cat:"URL Scan",      noKey:false, url:"https://urlscan.io/api/v1/search/",                         desc:"5000/mês grátis" },
  { name:"HaveIBeenPwned",     cat:"Breaches",      noKey:false, url:"https://haveibeenpwned.com/api/v3/",                        desc:"$3.50/mês, breaches email" },
  { name:"IPinfo.io",          cat:"IP/Geo",        noKey:false, url:"https://ipinfo.io/{ip}/json",                               desc:"50k/mês grátis" },
  { name:"Censys",             cat:"IoT/Infra",     noKey:false, url:"https://search.censys.io/api/v2/hosts/{ip}",                desc:"250/mês grátis" },
  { name:"BinaryEdge",         cat:"IoT/Infra",     noKey:false, url:"https://api.binaryedge.io/v2/query/ip/{ip}",                desc:"250/mês grátis" },
  { name:"IPHub",              cat:"Anonimato",     noKey:false, url:"https://v2.api.iphub.info/ip/{ip}",                         desc:"1k/dia grátis" },
  { name:"Hunter.io",          cat:"Email Intel",   noKey:false, url:"https://api.hunter.io/v2/email-verifier",                   desc:"25/mês grátis" },
  { name:"FullHunt.io",        cat:"Attack Surface",noKey:false, url:"https://fullhunt.io/api/v1/domain/{domain}/subdomains",     desc:"20/dia grátis" },
  { name:"Etherscan",          cat:"Blockchain ETH",noKey:false, url:"https://api.etherscan.io/api",                              desc:"100k/dia grátis" },
  { name:"IntelX",             cat:"Dark Web Intel",noKey:false, url:"https://2.intelx.io/phonebook/search",                      desc:"10/dia free tier" },
  { name:"Criminal IP",        cat:"Cyber Intel",   noKey:false, url:"https://api.criminalip.io/v1/asset/ip/report",              desc:"50 queries free" },
  { name:"Pulsedive",          cat:"Threat Intel",  noKey:false, url:"https://pulsedive.com/api/",                                desc:"30/min grátis" },
  { name:"CertSpotter",        cat:"SSL/Certs",     noKey:false, url:"https://api.certspotter.com/v1/issuances",                  desc:"100/hora grátis" },
  { name:"WHOIS XML API",      cat:"WHOIS",         noKey:false, url:"https://www.whoisxmlapi.com/whoisserver/WhoisService",       desc:"500/mês grátis" },
  { name:"IPGeolocation.io",   cat:"IP/Geo",        noKey:false, url:"https://api.ipgeolocation.io/ipgeo",                        desc:"30k/mês grátis" },
  { name:"Steam API",          cat:"Gaming/OSINT",  noKey:false, url:"https://api.steampowered.com/ISteamUser/",                  desc:"Grátis com key" },
  { name:"ADS-B Exchange",     cat:"Aviação",       noKey:false, url:"https://adsbexchange.com/api/aircraft/v2/",                 desc:"Key gratuita disponível" },
  { name:"AviationStack",      cat:"Aviação",       noKey:false, url:"https://api.aviationstack.com/v1/flights",                  desc:"100/mês grátis" },
  { name:"Netlas.io",          cat:"Internet Scan", noKey:false, url:"https://app.netlas.io/api/",                                desc:"50/dia grátis" },
  { name:"Onyphe",             cat:"IoT/Infra",     noKey:false, url:"https://www.onyphe.io/api/v2/simple/ip/{ip}",               desc:"10k/mês free" },
];

// ── AGENTS ────────────────────────────────────────────────────────────────
const AGENTS = [
  { id:"osint",   name:"OSINT Agent",       icon:"◎", color:"#00d4ff", desc:"Coleta automatizada de fontes abertas", caps:["IP Lookup","WHOIS","DNS Enum","SSL Certs","Subdomain Scan","BGP/ASN"], apis:["ip-api.com","crt.sh","HackerTarget","BGPView","Shodan InternetDB"] },
  { id:"threat",  name:"Threat Intel Agent",icon:"⚠", color:"#ff0040", desc:"Monitoramento de ameaças e IOCs",       caps:["IOC Lookup","Malware Analysis","C2 Detection","TTP Mapping"],      apis:["ThreatFox","MalwareBazaar","URLHaus","VirusTotal","AbuseIPDB"] },
  { id:"corr",    name:"Correlation Agent", icon:"⊛", color:"#a78bfa", desc:"Correlação de entidades e padrões",     caps:["Entity Linking","Pattern Detection","Graph Build","Timeline"],      apis:["SecurityTrails","Censys","BGPView","URLScan"] },
  { id:"darkweb", name:"DarkWeb Monitor",   icon:"◈", color:"#f59e0b", desc:"Monitoramento de leaks e pastes",       caps:["Leak Detection","Paste Monitor","Breach Check","Credential Hunt"], apis:["HaveIBeenPwned","IntelX","Psbdmp","EmailRep"] },
  { id:"vuln",    name:"Vuln Scanner Agent",icon:"⊗", color:"#ff6b35", desc:"Varredura e correlação de CVEs",        caps:["CVE Lookup","Exploit Search","Version Detection","CVSS Scoring"],  apis:["NVD NIST","OSV.dev","Shodan","Exploit-DB"] },
  { id:"geo",     name:"Geo Track Agent",   icon:"◉", color:"#00ff9d", desc:"Rastreamento geoespacial em tempo real",caps:["IP Geolocation","Flight Tracking","Cluster Analysis","AIS Track"],  apis:["OpenSky","ADSB.fi","ip-api.com","Nominatim"] },
  { id:"report",  name:"Report Agent",      icon:"≡", color:"#06b6d4", desc:"Geração automática de relatórios IA",   caps:["Auto Report","IOC Export","Executive Summary","MITRE Mapping"],   apis:["LLM configurado","All feeds"] },
];

// ── THREAT DATA UTILS ────────────────────────────────────────────────────
const THREAT_TYPES = ["APT","Ransomware","DDoS","Phishing","C2","SQLi","RCE","0-day","BruteForce","Botnet","Cryptominer","Backdoor","Rootkit","Spyware","Worm","Supply Chain"];
const COUNTRIES    = { RU:"🇷🇺 Rússia",CN:"🇨🇳 China",US:"🇺🇸 EUA",BR:"🇧🇷 Brasil",IR:"🇮🇷 Irã",KP:"🇰🇵 N.Coreia",UA:"🇺🇦 Ucrânia",DE:"🇩🇪 Alemanha",IN:"🇮🇳 Índia",FR:"🇫🇷 França",TR:"🇹🇷 Turquia",NL:"🇳🇱 Holanda",PK:"🇵🇰 Paquistão",BG:"🇧🇬 Bulgária" };
const CC_LIST      = Object.keys(COUNTRIES);
const LVLS         = { CRÍTICO:"#ff0040", ALTO:"#ff6b35", MÉDIO:"#f59e0b", BAIXO:"#00ff9d" };
const LVL_LIST     = Object.keys(LVLS);
const PORTS        = [21,22,25,53,80,443,445,1433,3306,3389,5432,6379,8080,8443,27017];
const TTPS         = ["T1566.001","T1059.003","T1190","T1133","T1021.001","T1078","T1486","T1071.001"];
const CC_COORDS    = { RU:[55.75,37.62],CN:[39.91,116.39],US:[38.89,-77.03],BR:[-15.78,-47.93],IR:[35.69,51.42],KP:[39.02,125.75],UA:[50.45,30.52],DE:[52.52,13.40],IN:[28.61,77.20],FR:[48.86,2.35],TR:[39.92,32.85],NL:[52.37,4.89],PK:[33.72,73.06],BG:[42.70,23.32] };

const rof   = a => a[Math.floor(Math.random()*a.length)];
const ri    = (a,b) => Math.floor(a+Math.random()*(b-a));
const rip   = () => `${ri(1,254)}.${ri(0,255)}.${ri(0,255)}.${ri(1,254)}`;
const mkT   = id => ({ id, type:rof(THREAT_TYPES), src:rip(), dst:rip(), cc:rof(CC_LIST), lvl:LVL_LIST[Math.floor(Math.pow(Math.random(),1.5)*4)%4], ts:new Date(Date.now()-ri(0,3600000)).toISOString(), port:rof(PORTS), ttp:rof(TTPS), conf:ri(55,99) });

// ── CSS ──────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@500;600;700&family=Orbitron:wght@400;700;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#020912;--s1:#060d1f;--s2:#0a1528;--br:#0d2545;--br2:#163660;
  --g:#00ff9d;--c:#00d4ff;--r:#ff0040;--o:#ff6b35;--y:#f59e0b;--p:#a78bfa;
  --tx:#c8d8f0;--mt:#4a6080;--mt2:#2a4060;
  --fm:'Share Tech Mono',monospace;--fh:'Orbitron',sans-serif;--fb:'Rajdhani',sans-serif;
}
body{background:var(--bg);color:var(--tx);font-family:var(--fb);overflow:hidden;height:100vh}
.scanline{position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,157,.008) 2px,rgba(0,255,157,.008) 4px);pointer-events:none;z-index:9999}
.grid{background-image:linear-gradient(rgba(0,212,255,.022) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,.022) 1px,transparent 1px);background-size:44px 44px}
.pnl{background:var(--s1);border:1px solid var(--br);border-radius:3px;position:relative;overflow:hidden}
.pnl::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--c),transparent);opacity:.4}
.pnl.gc::before{background:linear-gradient(90deg,transparent,var(--g),transparent)}
.pnl.rc::before{background:linear-gradient(90deg,transparent,var(--r),transparent)}
.pnl.yc::before{background:linear-gradient(90deg,transparent,var(--y),transparent)}
.btn{font-family:var(--fm);font-size:10px;padding:5px 11px;border:1px solid var(--br);background:transparent;color:var(--tx);cursor:pointer;transition:all .15s;text-transform:uppercase;letter-spacing:.08em;border-radius:2px;white-space:nowrap}
.btn:hover{border-color:var(--c);color:var(--c);background:rgba(0,212,255,.05)}
.btn:disabled{opacity:.35;cursor:not-allowed;pointer-events:none}
.btn.g{border-color:var(--g);color:var(--g)}.btn.g:hover{background:rgba(0,255,157,.07)}
.btn.r{border-color:var(--r);color:var(--r)}.btn.r:hover{background:rgba(255,0,64,.07)}
.btn.active{background:rgba(0,212,255,.07);border-color:var(--c);color:var(--c)}
.inp{background:var(--s2);border:1px solid var(--br);color:var(--tx);font-family:var(--fm);font-size:11px;padding:7px 10px;outline:none;width:100%;transition:border-color .2s;border-radius:2px}
.inp:focus{border-color:var(--c);box-shadow:0 0 8px rgba(0,212,255,.08)}
.inp::placeholder{color:var(--mt)}
.sel{background:var(--s2);border:1px solid var(--br);color:var(--tx);font-family:var(--fm);font-size:10px;padding:6px 8px;outline:none;border-radius:2px;cursor:pointer}
.sel option{background:var(--s1)}
.tag{display:inline-block;padding:2px 7px;font-family:var(--fm);font-size:9px;border-radius:2px;letter-spacing:.04em;white-space:nowrap}
.nav{padding:9px 14px;display:flex;align-items:center;gap:9px;cursor:pointer;transition:all .15s;border-left:2px solid transparent;color:var(--mt);font-family:var(--fm);font-size:9px;letter-spacing:.1em}
.nav:hover{color:var(--tx);background:rgba(0,212,255,.03)}
.nav.on{color:var(--c);border-left-color:var(--c);background:rgba(0,212,255,.05)}
.hdr{font-family:var(--fm);font-size:9px;color:var(--c);letter-spacing:.12em;padding:9px 14px;border-bottom:1px solid var(--br);flex-shrink:0}
.sb::-webkit-scrollbar{width:3px;height:3px}
.sb::-webkit-scrollbar-track{background:var(--bg)}
.sb::-webkit-scrollbar-thumb{background:var(--br2);border-radius:2px}
.sb::-webkit-scrollbar-thumb:hover{background:var(--c)}
.bar{height:2px;background:var(--br);border-radius:1px;overflow:hidden}
.bf{height:100%;border-radius:1px}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.2}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes fadein{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes radarSpin{to{transform:rotate(360deg)}}
.ap{animation:pulse 2s infinite}
.ab{animation:blink 1s step-end infinite}
.af{animation:fadein .2s ease-out}
.as{animation:spin .7s linear infinite}
/* Leaflet overrides */
.leaflet-container{background:#010814!important;font-family:var(--fm)!important}
.leaflet-popup-content-wrapper{background:rgba(6,13,31,.97)!important;border:1px solid #163660!important;border-radius:2px!important;box-shadow:0 0 30px rgba(0,0,0,.9),0 0 10px rgba(0,212,255,.1)!important;color:#c8d8f0!important}
.leaflet-popup-content{margin:12px 14px!important;font-family:'Share Tech Mono',monospace!important;font-size:10px!important}
.leaflet-popup-tip-container{display:none}
.leaflet-popup-close-button{color:#4a6080!important;top:6px!important;right:8px!important;font-size:14px!important}
.leaflet-popup-close-button:hover{color:#00d4ff!important;background:transparent!important}
.leaflet-control-zoom{border:1px solid #0d2545!important;background:transparent!important}
.leaflet-control-zoom a{background:rgba(6,13,31,.95)!important;color:#00d4ff!important;border-bottom:1px solid #0d2545!important;font-family:var(--fm)!important}
.leaflet-control-zoom a:hover{background:rgba(0,212,255,.08)!important}
.leaflet-bar{border:none!important}
.leaflet-tooltip{background:rgba(6,13,31,.95)!important;border:1px solid #0d2545!important;color:#00d4ff!important;font-family:'Share Tech Mono',monospace!important;font-size:9px!important;border-radius:2px!important;box-shadow:none!important;padding:4px 8px!important}
.leaflet-tooltip::before{display:none!important}
.leaflet-control-attribution{display:none}
`;

// ── RADAR ────────────────────────────────────────────────────────────────
function Radar() {
  const ref = useRef(null);
  const dots = useRef(Array.from({length:20},()=>{ const a=Math.random()*Math.PI*2,d=Math.random()*80; return {x:Math.cos(a)*d,y:Math.sin(a)*d,life:Math.random(),crit:Math.random()>.62}; }));
  useEffect(()=>{
    const c=ref.current; if(!c) return;
    const ctx=c.getContext("2d"); const S=c.width,cx=S/2,cy=S/2,R=S/2-8;
    let ang=0,raf;
    const draw=()=>{
      ctx.clearRect(0,0,S,S); ctx.fillStyle="#020912"; ctx.fillRect(0,0,S,S);
      [1,.75,.5,.25].forEach(f=>{ctx.beginPath();ctx.arc(cx,cy,R*f,0,Math.PI*2);ctx.strokeStyle=`rgba(0,212,255,${f*.1})`;ctx.lineWidth=1;ctx.stroke();});
      ctx.strokeStyle="rgba(0,212,255,.06)";ctx.lineWidth=.5;
      ctx.beginPath();ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.stroke();
      ctx.beginPath();ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.stroke();
      ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
      const g=ctx.createLinearGradient(0,0,R,0);
      g.addColorStop(0,"rgba(0,255,157,.55)");g.addColorStop(1,"rgba(0,255,157,0)");
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,-Math.PI/5,0);ctx.fillStyle=g;ctx.fill();
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(R,0);ctx.strokeStyle="rgba(0,255,157,.85)";ctx.lineWidth=1.5;ctx.stroke();
      ctx.restore();
      dots.current.forEach(b=>{
        b.life=(b.life+.003)%1;
        ctx.beginPath();ctx.arc(cx+b.x,cy+b.y,b.crit?3:1.5,0,Math.PI*2);
        ctx.fillStyle=b.crit?`rgba(255,0,64,${b.life})`:`rgba(0,255,157,${b.life})`;ctx.fill();
      });
      ctx.beginPath();ctx.arc(cx,cy,3.5,0,Math.PI*2);ctx.fillStyle="#00d4ff";ctx.fill();
      ang+=.02;raf=requestAnimationFrame(draw);
    };
    draw(); return()=>cancelAnimationFrame(raf);
  },[]);
  return <canvas ref={ref} width={175} height={175} style={{borderRadius:"50%",border:"1px solid rgba(0,212,255,.12)"}}/>;
}

// ── REAL LEAFLET MAP ─────────────────────────────────────────────────────
function MapView({ threats, addLog }) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);  // { map, tiles }
  const threatLayerRef  = useRef([]);
  const aircraftLayerRef= useRef([]);
  const [leafletReady, setLeafletReady] = useState(false);
  const [baseLayer,    setBaseLayer]    = useState("satellite");
  const [showAircraft, setShowAircraft] = useState(false);
  const [showHeatmap,  setShowHeatmap]  = useState(false);
  const [aircraft,     setAircraft]     = useState([]);
  const [acCount,      setAcCount]      = useState(0);
  const [fetchStatus,  setFetchStatus]  = useState("idle"); // idle | fetching | ok | err

  // Load Leaflet from CDN
  useEffect(()=>{
    if(window.L){ setLeafletReady(true); return; }
    const existL = document.querySelector('link[href*="leaflet"]');
    if(!existL){
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(link);
    }
    const existS = document.querySelector('script[src*="leaflet"]');
    if(existS){ existS.addEventListener("load",()=>setLeafletReady(true)); return; }
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    s.onload = ()=>setLeafletReady(true);
    s.onerror = ()=>addLog("[MAP] Falha ao carregar Leaflet do CDN","crit");
    document.head.appendChild(s);
  },[]);

  // Init map
  useEffect(()=>{
    if(!leafletReady || !containerRef.current || mapRef.current) return;
    const L = window.L;
    const map = L.map(containerRef.current,{center:[20,0],zoom:2,minZoom:1,maxZoom:18,zoomControl:false,attributionControl:false});

    // Tile layers
    const tiles = {
      satellite: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,tileSize:256}),
      dark:      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",{maxZoom:19,subdomains:"abcd"}),
      hybrid:    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19}),
      labels:    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png",{maxZoom:19,subdomains:"abcd",opacity:.75,zIndex:500}),
    };
    tiles.satellite.addTo(map);
    tiles.labels.addTo(map);
    L.control.zoom({position:"bottomright"}).addTo(map);
    mapRef.current = {map,tiles};
    addLog("[MAP] Leaflet iniciado · Satélite ESRI World Imagery","ok");
    return ()=>{ if(mapRef.current){mapRef.current.map.remove();mapRef.current=null;} };
  },[leafletReady]);

  // Update base layer
  useEffect(()=>{
    if(!mapRef.current) return;
    const {map,tiles}=mapRef.current;
    Object.values(tiles).forEach(t=>{ if(map.hasLayer(t)) map.removeLayer(t); });
    if(baseLayer==="satellite"){ tiles.satellite.addTo(map); tiles.labels.addTo(map); }
    else if(baseLayer==="dark"){ tiles.dark.addTo(map); }
    else if(baseLayer==="hybrid"){ tiles.hybrid.addTo(map); tiles.labels.addTo(map); }
  },[baseLayer]);

  // Threat markers + attack lines
  useEffect(()=>{
    if(!mapRef.current) return;
    const {map}=mapRef.current; const L=window.L;
    threatLayerRef.current.forEach(l=>{ try{map.removeLayer(l);}catch(e){} });
    threatLayerRef.current=[];

    const byCC={};
    threats.forEach(t=>{ if(!byCC[t.cc]) byCC[t.cc]={count:0,crits:0,types:new Set()}; byCC[t.cc].count++; byCC[t.cc].crits+=(t.lvl==="CRÍTICO"?1:0); byCC[t.cc].types.add(t.type); });

    const TARGET=[-15.78,-47.93];

    // Target marker (HQ)
    const hqIcon=L.divIcon({className:"",html:`<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center"><div style="position:absolute;width:28px;height:28px;border-radius:50%;border:2px solid #00ff9d;animation:pulse 2s infinite;background:rgba(0,255,157,.08)"></div><div style="width:8px;height:8px;border-radius:50%;background:#00ff9d;box-shadow:0 0 10px #00ff9d"></div></div>`,iconSize:[28,28],iconAnchor:[14,14]});
    const hqM=L.marker(TARGET,{icon:hqIcon,zIndexOffset:1000});
    hqM.bindPopup(`<div style="color:#00ff9d;letter-spacing:.08em">◎ NEXUS HQ — BRASÍLIA<br><span style="color:#4a6080;font-size:9px">Centro de Operações Ativo</span></div>`);
    hqM.addTo(map); threatLayerRef.current.push(hqM);

    Object.entries(CC_COORDS).forEach(([cc,coord])=>{
      const d=byCC[cc]; if(!d) return;
      const color=d.crits>4?"#ff0040":d.count>8?"#ff6b35":d.count>4?"#f59e0b":"#00d4ff";
      const sz=Math.max(26,Math.min(52,14+d.count*.8));

      // Attack arc (dashed polyline)
      const line=L.polyline([coord,TARGET],{color,weight:1.2,opacity:.4,dashArray:"6 10"});
      line.addTo(map); threatLayerRef.current.push(line);

      // Animated pulse marker
      const mIcon=L.divIcon({
        className:"",
        html:`<div style="position:relative;width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center">
          <div style="position:absolute;inset:0;border-radius:50%;background:${color}18;border:1.5px solid ${color};box-shadow:0 0 ${sz*.4}px ${color}55;animation:pulse 2s infinite ${Math.random()*2}s"></div>
          <div style="font-family:'Share Tech Mono',monospace;font-size:${d.count>9?10:9}px;color:${color};font-weight:bold;z-index:1;line-height:1;text-align:center">${d.count}</div>
        </div>`,
        iconSize:[sz,sz],iconAnchor:[sz/2,sz/2],
      });
      const marker=L.marker(coord,{icon:mIcon});
      const typeList=[...d.types].slice(0,4).join(", ");
      marker.bindPopup(`<div>
        <div style="color:${color};font-size:11px;margin-bottom:8px;letter-spacing:.08em">▲ ${cc} — ${COUNTRIES[cc]?.replace(/🇷🇺|🇨🇳|🇺🇸|🇧🇷|🇮🇷|🇰🇵|🇺🇦|🇩🇪|🇮🇳|🇫🇷|🇹🇷|🇳🇱|🇵🇰|🇧🇬/,"").trim()}</div>
        <div style="color:#c8d8f0">Ameaças: <b style="color:${color}">${d.count}</b></div>
        <div style="color:#c8d8f0">Críticas: <b style="color:#ff0040">${d.crits}</b></div>
        <div style="color:#4a6080;margin-top:6px;font-size:9px">${typeList}</div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #0d2545">
          <span style="color:#4a6080;font-size:9px">Coords: ${coord[0].toFixed(2)}, ${coord[1].toFixed(2)}</span>
        </div>
      </div>`);
      marker.addTo(map); threatLayerRef.current.push(marker);
    });
  },[threats,mapRef.current]);

  // Fetch OpenSky aircraft (real API)
  const fetchAircraft = useCallback(async()=>{
    setFetchStatus("fetching");
    try{
      const r=await fetch("https://opensky-network.org/api/states/all");
      if(!r.ok) throw new Error(`HTTP ${r.status}`);
      const d=await r.json();
      const states=(d.states||[]).filter(s=>s[5]&&s[6]&&s[8]===false).slice(0,150);
      setAircraft(states);
      setAcCount(d.states?.length||0);
      setFetchStatus("ok");
      addLog(`[MAP] OpenSky: ${states.length} aeronaves carregadas (total: ${d.states?.length||0})`,"ok");
    }catch(e){
      setFetchStatus("err");
      addLog(`[MAP] OpenSky erro: ${e.message}`,"warn");
    }
  },[addLog]);

  useEffect(()=>{
    if(!showAircraft) return;
    fetchAircraft();
    const iv=setInterval(fetchAircraft,30000);
    return()=>clearInterval(iv);
  },[showAircraft,fetchAircraft]);

  // Aircraft markers
  useEffect(()=>{
    if(!mapRef.current) return;
    const {map}=mapRef.current; const L=window.L;
    aircraftLayerRef.current.forEach(m=>{ try{map.removeLayer(m);}catch(e){} });
    aircraftLayerRef.current=[];
    if(!showAircraft||!aircraft.length) return;
    aircraft.forEach(s=>{
      const [icao24,,,,_v,lng,lat,,,,hdg,,,,callsign,,,]=s;
      if(!lat||!lng) return;
      const heading=hdg||0;
      const icon=L.divIcon({
        className:"",
        html:`<div style="transform:rotate(${heading}deg);color:#00d4ff;font-size:13px;text-shadow:0 0 6px rgba(0,212,255,.7);line-height:1">✈</div>`,
        iconSize:[16,16],iconAnchor:[8,8],
      });
      const m=L.marker([lat,lng],{icon,zIndexOffset:900});
      const cs=(callsign||icao24||"N/A").trim();
      m.bindTooltip(`${cs} · alt:${s[7]?Math.round(s[7])+"m":"?"}`,{permanent:false,direction:"top"});
      m.addTo(map);
      aircraftLayerRef.current.push(m);
    });
  },[aircraft,showAircraft]);

  return (
    <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      {/* Controls */}
      <div style={{padding:"8px 14px",borderBottom:"1px solid #0d2545",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0,gap:8,flexWrap:"wrap"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontFamily:"var(--fm)",fontSize:10,color:"#00d4ff",letterSpacing:".1em"}}>◉ MAPA SATÉLITE REAL</span>
          <span className="tag" style={{background:"rgba(0,212,255,.06)",color:"#00d4ff",border:"1px solid #0d2545",fontSize:7}}>ESRI World Imagery</span>
          <span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.2)",fontSize:8}}>● {threats.filter(t=>t.lvl==="CRÍTICO").length} CRÍTICOS</span>
        </div>
        <div style={{display:"flex",gap:5,alignItems:"center",flexWrap:"wrap"}}>
          {[["satellite","🛰 SATÉLITE"],["dark","🌑 DARK"],["hybrid","🌍 HÍBRIDO"]].map(([v,l])=>(
            <button key={v} className={`btn${baseLayer===v?" active":""}`} style={{fontSize:8}} onClick={()=>setBaseLayer(v)}>{l}</button>
          ))}
          <button className={`btn${showAircraft?" active":""}`} style={{fontSize:8,borderColor:showAircraft?"#00d4ff":"#0d2545",color:showAircraft?"#00d4ff":"#4a6080"}} onClick={()=>setShowAircraft(p=>!p)}>
            ✈ AVIÕES {showAircraft&&fetchStatus==="ok"?`(${aircraft.length})`:showAircraft&&fetchStatus==="fetching"?"...":""}
          </button>
          {showAircraft&&<span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080"}}>Total global: {acCount.toLocaleString()}</span>}
        </div>
      </div>

      {/* Map container */}
      <div style={{flex:1,position:"relative",overflow:"hidden"}}>
        <div ref={containerRef} style={{width:"100%",height:"100%"}}/>
        {!leafletReady&&(
          <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:"#020912",flexDirection:"column",gap:12,zIndex:1}}>
            <div className="as" style={{width:22,height:22,border:"2px solid #00d4ff",borderTopColor:"transparent",borderRadius:"50%"}}/>
            <div style={{fontFamily:"var(--fm)",fontSize:11,color:"#00d4ff"}}>Carregando Leaflet + tiles satélite...</div>
            <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080"}}>ESRI World Imagery · CartoDB Dark · OpenSky</div>
          </div>
        )}

        {/* Map overlay legend */}
        {leafletReady&&(
          <div style={{position:"absolute",top:10,right:10,background:"rgba(2,9,18,.94)",border:"1px solid #0d2545",padding:12,zIndex:1000,minWidth:175}}>
            <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",marginBottom:7,letterSpacing:".1em"}}>AMEAÇAS POR NÍVEL</div>
            {Object.entries(LVLS).map(([l,c])=>(
              <div key={l} style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                <div style={{width:14,height:2,background:c,borderRadius:1}}/>
                <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",flex:1}}>{l}</span>
                <span style={{fontFamily:"var(--fm)",fontSize:8,color:c}}>{threats.filter(t=>t.lvl===l).length}</span>
              </div>
            ))}
            <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid #0d2545"}}>
              <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#00ff9d",marginBottom:2}}>◎ NEXUS HQ (alvo)</div>
              <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#00d4ff",marginBottom:2}}>○ Origens de ataque</div>
              <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginBottom:2}}>--- Vetores de ataque</div>
              {showAircraft&&<div style={{fontFamily:"var(--fm)",fontSize:7,color:"#00d4ff",marginTop:4}}>✈ OpenSky Network (real-time)</div>}
            </div>
            <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid #0d2545"}}>
              <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080"}}>Tiles: ESRI + CartoDB</div>
              <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080"}}>Click marcador = detalhes</div>
            </div>
          </div>
        )}

        {/* Bottom stats bar */}
        {leafletReady&&(
          <div style={{position:"absolute",bottom:0,left:0,right:0,background:"rgba(2,9,18,.88)",borderTop:"1px solid #0d2545",padding:"5px 12px",zIndex:1000,display:"flex",gap:16,alignItems:"center"}}>
            {[["ORIGENS",Object.keys(CC_COORDS).filter(cc=>threats.some(t=>t.cc===cc)).length,"#00d4ff"],["ATAQUES ATIVOS",threats.length,"#ff6b35"],["CRÍTICOS",threats.filter(t=>t.lvl==="CRÍTICO").length,"#ff0040"],["AVIÕES RASTREADOS",showAircraft?aircraft.length:"OFF","#f59e0b"]].map(([l,v,c])=>(
              <div key={l} style={{display:"flex",gap:6,alignItems:"center"}}>
                <span style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080"}}>{l}:</span>
                <span style={{fontFamily:"var(--fm)",fontSize:9,color:c,fontWeight:"bold"}}>{v}</span>
              </div>
            ))}
            <div style={{marginLeft:"auto",fontFamily:"var(--fm)",fontSize:7,color:"#4a6080"}}>
              Mapa: ESRI World Imagery · Aviões: OpenSky Network · Rótulos: CartoDB Dark Matter
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── GRAPH ────────────────────────────────────────────────────────────────
function Graph({ nodes, edges, onSel }) {
  const [pos, setPos] = useState({});
  const [sel, setSel] = useState(null);
  useEffect(()=>{ if(!nodes.length) return; const p={}; p[nodes[0]?.id]={x:265,y:170}; nodes.slice(1).forEach((n,i)=>{ const a=(i/(nodes.length-1))*Math.PI*2; p[n.id]={x:265+Math.cos(a)*(88+Math.random()*60),y:170+Math.sin(a)*(78+Math.random()*50)}; }); setPos(p); },[nodes]);
  const NC={ip:"#00d4ff",domain:"#00ff9d",email:"#f59e0b",org:"#a78bfa",hash:"#ff6b35",user:"#ff0040",cert:"#06b6d4",asn:"#84cc16"};
  return (
    <svg viewBox="0 0 530 345" style={{width:"100%",height:"100%"}}>
      <defs><marker id="arr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L0,5 L5,2.5z" fill="rgba(0,212,255,.3)"/></marker></defs>
      {edges.map((e,i)=>{ const s=pos[e.source],t=pos[e.target]; if(!s||!t) return null; return <g key={i}><line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="rgba(0,212,255,.12)" strokeWidth="1" markerEnd="url(#arr)"/><text x={(s.x+t.x)/2} y={(s.y+t.y)/2-4} fill="rgba(0,212,255,.3)" fontSize="7" fontFamily="Share Tech Mono" textAnchor="middle">{e.label}</text></g>; })}
      {nodes.map(n=>{ const p=pos[n.id]; if(!p) return null; const col=NC[n.type]||"#fff"; return <g key={n.id} style={{cursor:"pointer"}} onClick={()=>{setSel(n);onSel&&onSel(n);}} transform={`translate(${p.x},${p.y})`}><circle r={sel?.id===n.id?19:13} fill={`${col}12`} stroke={col} strokeWidth={sel?.id===n.id?2:1}/><circle r={3.5} fill={col}/><text y={-18} fill={col} fontSize="8" fontFamily="Share Tech Mono" textAnchor="middle">{(n.label||"").slice(0,18)}</text><text y={-9} fill="rgba(200,216,240,.3)" fontSize="6.5" fontFamily="Share Tech Mono" textAnchor="middle">{n.type}</text></g>; })}
      {sel&&<g transform="translate(4,4)"><rect width="196" height="78" fill="rgba(6,13,31,.96)" stroke="rgba(0,212,255,.25)" rx="2"/><text x="8" y="16" fill="#00d4ff" fontSize="8" fontFamily="Share Tech Mono">[{sel.type?.toUpperCase()}]</text><text x="8" y="28" fill="#c8d8f0" fontSize="8.5" fontFamily="Share Tech Mono">{sel.label}</text>{sel.meta&&Object.entries(sel.meta).slice(0,4).map(([k,v],i)=><text key={k} x="8" y={42+i*10} fill="#4a6080" fontSize="7" fontFamily="Share Tech Mono">{k}: {String(v).slice(0,24)}</text>)}</g>}
    </svg>
  );
}

// ── AGENT CARD (separate component to avoid hook-in-map) ─────────────────
function AgentCard({ agent, status, logs, isActive, onToggle, onRun }) {
  const [task, setTask] = useState("");
  const running = status === "running";
  return (
    <div className="pnl" style={{padding:0,border:`1px solid ${running?agent.color+"35":"#0d2545"}`,transition:"border-color .3s"}}>
      <div style={{padding:"10px 14px",borderBottom:"1px solid #0d2545",display:"flex",alignItems:"center",gap:10}}>
        <span style={{color:agent.color,fontSize:15,flexShrink:0}}>{agent.icon}</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontFamily:"var(--fm)",fontSize:11,color:"#c8d8f0"}}>{agent.name}</div>
          <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{agent.desc}</div>
        </div>
        <span className={`tag${running?" ap":""}`} style={{background:running?`${agent.color}14`:"transparent",color:running?agent.color:"#4a6080",border:`1px solid ${running?agent.color+"30":"#0d2545"}`,fontSize:7,flexShrink:0}}>
          {running?"● RUN":"○ IDLE"}
        </span>
        <button className="btn" style={{fontSize:8,padding:"3px 8px",borderColor:isActive?agent.color:"#0d2545",color:isActive?agent.color:"#4a6080",flexShrink:0}} onClick={onToggle}>
          {isActive?"OFF":"ON"}
        </button>
      </div>
      <div style={{padding:"10px 14px"}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:7}}>
          {agent.caps.map(cp=><span key={cp} className="tag" style={{background:`${agent.color}0c`,color:agent.color,border:`1px solid ${agent.color}22`,fontSize:7}}>{cp}</span>)}
        </div>
        <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginBottom:7}}>APIs: {agent.apis.join(" · ")}</div>
        <div style={{display:"flex",gap:6,marginBottom:7}}>
          <input className="inp" style={{fontSize:10,padding:"5px 8px"}} placeholder={`Tarefa para ${agent.name}...`} value={task} onChange={e=>setTask(e.target.value)} onKeyDown={e=>e.key==="Enter"&&onRun(agent.id,task)}/>
          <button className="btn" style={{fontSize:8,borderColor:agent.color,color:agent.color,padding:"5px 10px"}} onClick={()=>onRun(agent.id,task)} disabled={!isActive||running}>RUN</button>
        </div>
        <div style={{height:62,overflow:"auto",background:"#020912",padding:"6px 8px",borderRadius:2,border:"1px solid #0d2545"}} className="sb">
          {(logs||[]).slice(0,6).map((l,i)=><div key={i} style={{fontFamily:"var(--fm)",fontSize:8,color:agent.color,marginBottom:2}}><span style={{color:"#2a4060"}}>[{l.ts}]</span> {l.msg.slice(0,100)}</div>)}
          {!(logs||[]).length&&<span style={{fontFamily:"var(--fm)",fontSize:8,color:"#2a4060"}}>Aguardando tarefa... <span className="ab">_</span></span>}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════════════
export default function App() {
  const [mod,  setMod]  = useState("dashboard");
  const [time, setTime] = useState(new Date());
  const [threats,  setThreats]  = useState(()=>Array.from({length:35},(_,i)=>mkT(i)));
  const [alerts,   setAlerts]   = useState([]);
  const [sysLogs,  setSysLogs]  = useState([
    {ts:"00:00:01",msg:"NEXUS CIOC v3 iniciado",t:"ok"},
    {ts:"00:00:02",msg:`${OSINT_APIS.length} APIs carregadas (${OSINT_APIS.filter(a=>a.noKey).length} sem key)`,t:"ok"},
    {ts:"00:00:03",msg:"Leaflet + ESRI satellite tiles configurados",t:"ok"},
    {ts:"00:00:04",msg:`${AGENTS.length} agentes autônomos instanciados`,t:"ok"},
    {ts:"00:00:05",msg:`${Object.values(LLM_PROVIDERS).flatMap(p=>p.models).length} modelos LLM disponíveis`,t:"ok"},
  ]);
  const [stats, setStats] = useState({total:5891,crit:73,blocked:4102,iocs:16540});

  // LLM
  const [prov,  setProv]  = useState("groq");
  const [model, setModel] = useState("llama-3.3-70b-versatile");
  const [keys,  setKeys]  = useState({});

  // OSINT
  const [query,  setQuery]  = useState("");
  const [qtype,  setQtype]  = useState("auto");
  const [busy,   setBusy]   = useState(false);
  const [result, setResult] = useState(null);
  const [graph,  setGraph]  = useState({nodes:[],edges:[]});
  const [aiOut,  setAiOut]  = useState("");
  const [aiWait, setAiWait] = useState(false);

  // Agents
  const [agStatus, setAgStatus] = useState(()=>Object.fromEntries(AGENTS.map(a=>[a.id,"idle"])));
  const [agLogs,   setAgLogs]   = useState({});
  const [agActive, setAgActive] = useState(()=>new Set(["osint","threat","corr"]));

  // Report
  const [rptTxt,  setRptTxt]  = useState("");
  const [rptBusy, setRptBusy] = useState(false);
  const [rptType, setRptType] = useState("executive");

  // APIs filter
  const [apiQ,   setApiQ]   = useState("");
  const [apiCat, setApiCat] = useState("Todos");

  // Clock
  useEffect(()=>{ const iv=setInterval(()=>setTime(new Date()),1000); return()=>clearInterval(iv); },[]);

  // Live threat feed
  useEffect(()=>{
    const iv=setInterval(()=>{
      const t=mkT(Date.now()%100000);
      setThreats(p=>[t,...p.slice(0,59)]);
      setStats(p=>({...p,total:p.total+1,crit:t.lvl==="CRÍTICO"?p.crit+1:p.crit,blocked:Math.random()>.45?p.blocked+1:p.blocked}));
      if(t.lvl==="CRÍTICO"||Math.random()>.65){
        const msg=`[${t.type}] ${t.src} → ${t.dst} | ${t.cc} | :${t.port} | ${t.ttp}`;
        setAlerts(p=>[{id:Date.now(),msg,lvl:t.lvl,ts:new Date().toISOString()},...p.slice(0,49)]);
        addLog(msg,t.lvl==="CRÍTICO"?"crit":"warn");
      }
    },2400);
    return()=>clearInterval(iv);
  },[]);

  // Agents heartbeat
  useEffect(()=>{
    const iv=setInterval(()=>{
      agActive.forEach(id=>{
        setAgStatus(p=>({...p,[id]:"running"}));
        const msgs=[
          `Consultando ${rof(["ip-api.com","crt.sh","ThreatFox","BGPView","HackerTarget","NVD NIST"])}...`,
          `Processando ${ri(2,50)} IOCs via ${rof(["URLHaus","MalwareBazaar","ThreatFox"])}`,
          `Correlacionando via ${rof(["Groq Llama 3.3","OpenRouter","Together AI","Ollama local"])}...`,
          `CVE-${new Date().getFullYear()}-${ri(1000,99999)} mapeado`,
          `MITRE ATT&CK ${rof(TTPS)} confirmado`,
        ];
        setAgLogs(p=>({...p,[id]:[{ts:new Date().toTimeString().slice(0,8),msg:rof(msgs)},...(p[id]||[]).slice(0,19)]}));
        setTimeout(()=>setAgStatus(p=>({...p,[id]:"idle"})),1700);
      });
    },3900);
    return()=>clearInterval(iv);
  },[agActive]);

  const addLog=useCallback((msg,t="info")=>setSysLogs(p=>[{ts:new Date().toTimeString().slice(0,8),msg,t},...p.slice(0,99)]),[]);
  const TS=s=>new Date(s).toTimeString().slice(0,8);
  const logC=t=>t==="crit"?"#ff0040":t==="warn"?"#ff6b35":t==="ok"?"#00ff9d":"#4a6080";

  // ── LLM CALL ───────────────────────────────────────────────────────
  const callLLM=useCallback(async(prompt,sys="Você é NEXUS, analista sênior de cibersegurança e OSINT nível CIA/FBI. Responda em português brasileiro de forma técnica e estruturada.")=>{
    const p=LLM_PROVIDERS[prov]; const key=keys[prov]||"";
    if(!p) throw new Error("Provider inválido");
    if(prov==="ollama"){
      const base=keys.ollama_url||"http://localhost:11434";
      const r=await fetch(`${base}/api/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model,stream:false,messages:[{role:"system",content:sys},{role:"user",content:prompt}]})});
      if(!r.ok) throw new Error(`Ollama HTTP ${r.status}`);
      const d=await r.json(); return d.message?.content||d.response||"Sem resposta";
    }
    if(prov==="cohere"){
      const r=await fetch(p.url,{method:"POST",headers:{"Authorization":`Bearer ${key}`,"Content-Type":"application/json","accept":"application/json"},body:JSON.stringify({model,message:prompt,preamble:sys})});
      if(!r.ok) throw new Error(`Cohere ${r.status}`);
      const d=await r.json(); return d.text||"Sem resposta Cohere";
    }
    const h={"Content-Type":"application/json"};
    if(key) h["Authorization"]=`Bearer ${key}`;
    if(prov==="openrouter"){ h["HTTP-Referer"]="https://nexus-cioc.local"; h["X-Title"]="NEXUS CIOC v3"; }
    const r=await fetch(p.url,{method:"POST",headers:h,body:JSON.stringify({model,max_tokens:1400,temperature:.25,messages:[{role:"system",content:sys},{role:"user",content:prompt}]})});
    if(!r.ok) throw new Error(`${prov} HTTP ${r.status}: ${(await r.text()).slice(0,200)}`);
    const d=await r.json(); return d.choices?.[0]?.message?.content||"Sem resposta";
  },[prov,model,keys]);

  // ── OSINT COLLECT ───────────────────────────────────────────────────
  const collectOSINT=useCallback(async(q,type)=>{
    const res={};
    const sg=async(name,url,opts={})=>{ try{ const r=await fetch(url,opts); const ct=r.headers.get("content-type")||""; res[name]=ct.includes("json")?await r.json():await r.text(); }catch(e){ res[name]={error:e.message}; } };
    if(type==="ip"){
      await Promise.all([
        sg("ip_api",`https://ip-api.com/json/${q}?fields=66846719`),
        sg("ipwhois",`https://ipwhois.io/json/${q}`),
        sg("shodan_idb",`https://internetdb.shodan.io/${q}`),
        sg("bgpview",`https://api.bgpview.io/ip/${q}`),
        sg("rdap",`https://rdap.arin.net/registry/ip/${q}`),
        sg("ipsb",`https://api.ip.sb/geoip/${q}`),
      ]);
      if(keys.abuseipdb) await sg("abuseipdb",`https://api.abuseipdb.com/api/v2/check?ipAddress=${q}&maxAgeInDays=90`,{headers:{Key:keys.abuseipdb,Accept:"application/json"}});
      if(keys.greynoise) await sg("greynoise",`https://api.greynoise.io/v3/community/${q}`,{headers:{key:keys.greynoise}});
      if(keys.virustotal) await sg("virustotal",`https://www.virustotal.com/api/v3/ip_addresses/${q}`,{headers:{"x-apikey":keys.virustotal}});
      if(keys.shodan) await sg("shodan",`https://api.shodan.io/shodan/host/${q}?key=${keys.shodan}`);
    }
    if(type==="domain"){
      await Promise.all([
        sg("crtsh",`https://crt.sh/?q=${q}&output=json`),
        sg("hackertarget_hosts",`https://api.hackertarget.com/hostsearch/?q=${q}`),
        sg("hackertarget_dns",`https://api.hackertarget.com/dnslookup/?q=${q}`),
        sg("hackertarget_revip",`https://api.hackertarget.com/reverseiplookup/?q=${q}`),
        sg("wayback",`http://web.archive.org/cdx/search/cdx?url=${q}&output=json&limit=6`),
      ]);
      if(keys.virustotal) await sg("virustotal",`https://www.virustotal.com/api/v3/domains/${q}`,{headers:{"x-apikey":keys.virustotal}});
      if(keys.securitytrails) await sg("securitytrails",`https://api.securitytrails.com/v1/domain/${q}`,{headers:{APIKEY:keys.securitytrails}});
      if(keys.urlscan) await sg("urlscan",`https://urlscan.io/api/v1/search/?q=domain:${q}&size=5`,{headers:{"API-Key":keys.urlscan}});
    }
    if(type==="email"){
      await sg("emailrep",`https://emailrep.io/${q}`,{headers:{"User-Agent":"nexus-cioc/3.0"}});
      if(keys.haveibeenpwned) await sg("hibp",`https://haveibeenpwned.com/api/v3/breachedaccount/${q}`,{headers:{"hibp-api-key":keys.haveibeenpwned,"User-Agent":"nexus-cioc"}});
    }
    if(type==="cnpj"){
      const c=q.replace(/\D/g,"");
      await Promise.all([sg("brasilapi",`https://brasilapi.com.br/api/cnpj/v1/${c}`),sg("receitaws",`https://receitaws.com.br/v1/cnpj/${c}`)]);
    }
    if(type==="username"){ await sg("github",`https://api.github.com/users/${q}`); await sg("keybase",`https://keybase.io/_/api/1.0/user/lookup.json?usernames=${q}`); }
    if(type==="hash"){
      await sg("threatfox",`https://threatfox-api.abuse.ch/api/v1/`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"search_hash",hash:q})});
      await sg("malwarebazaar",`https://mb-api.abuse.ch/api/v1/`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:`query=get_info&hash256=${q}`});
      if(keys.virustotal) await sg("virustotal",`https://www.virustotal.com/api/v3/files/${q}`,{headers:{"x-apikey":keys.virustotal}});
    }
    if(type==="cep"){ await Promise.all([sg("viacep",`https://viacep.com.br/ws/${q.replace(/\D/g,"")}/json/`),sg("brasilapi_cep",`https://brasilapi.com.br/api/cep/v2/${q.replace(/\D/g,"")}`)]); }
    return res;
  },[keys]);

  // ── INVESTIGATE ─────────────────────────────────────────────────────
  const investigate=useCallback(async()=>{
    if(!query.trim()) return;
    setBusy(true); setAiWait(true); setAiOut(""); setResult(null);
    const q=query.trim();
    let type=qtype;
    if(type==="auto"){
      if(/^\d{1,3}(\.\d{1,3}){3}$/.test(q))         type="ip";
      else if(/@/.test(q))                            type="email";
      else if(/^\d{14}$/.test(q))                    type="cnpj";
      else if(/^\d{8}$/.test(q))                     type="cep";
      else if(/^\d{11}$/.test(q))                    type="cpf";
      else if(/^[a-f0-9]{32,64}$/i.test(q))          type="hash";
      else if(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(q)) type="domain";
      else                                            type="username";
    }
    addLog(`[OSINT] Investigando: ${q} [${type}]`,"info");
    const data=await collectOSINT(q,type);
    addLog(`[OSINT] ${Object.keys(data).length} fontes responderam`,"ok");
    setResult({q,type,data});

    // Build graph
    const nodes=[{id:"root",label:q.slice(0,22),type,meta:data}];
    const edges=[];
    if(type==="ip"){
      const gi=data.ip_api||data.ipsb||{};
      if(gi.org||gi.isp){nodes.push({id:"asn",label:(gi.org||gi.isp||"").slice(0,20),type:"asn",meta:{}});edges.push({source:"root",target:"asn",label:"ASN"});}
      if(gi.country){nodes.push({id:"geo",label:`${gi.city||""} ${gi.country||""}`.trim().slice(0,18),type:"org",meta:{}});edges.push({source:"root",target:"geo",label:"geo"});}
      const sd=data.shodan_idb||{};
      (sd.hostnames||[]).slice(0,2).forEach((h,i)=>{nodes.push({id:`h${i}`,label:h.slice(0,20),type:"domain",meta:{}});edges.push({source:"root",target:`h${i}`,label:"hostname"});});
    }else if(type==="domain"){
      const certs=Array.isArray(data.crtsh)?data.crtsh.slice(0,4):[];
      certs.forEach((c,i)=>{nodes.push({id:`c${i}`,label:(c.name_value||"").slice(0,20),type:"cert",meta:c});edges.push({source:"root",target:`c${i}`,label:"cert"});});
      const subs=typeof data.hackertarget_hosts==="string"?data.hackertarget_hosts.split("\n").filter(Boolean).slice(0,4):[];
      subs.forEach((s,i)=>{nodes.push({id:`s${i}`,label:s.split(",")[0].slice(0,20),type:"domain",meta:{}});edges.push({source:"root",target:`s${i}`,label:"subdomain"});});
    }else if(type==="email"){
      const er=data.emailrep||{};
      if(er.details?.profiles) Object.entries(er.details.profiles).forEach(([k,v],i)=>{ if(v&&i<4){nodes.push({id:`p${i}`,label:k,type:"user",meta:{}});edges.push({source:"root",target:`p${i}`,label:"perfil"});} });
    }
    setGraph({nodes,edges});

    try{
      addLog(`[AI] Enviando para ${prov}/${model}...`,"info");
      const txt=await callLLM(
        `ALVO: ${q} | TIPO: ${type.toUpperCase()}
DADOS COLETADOS (APIs reais):
${JSON.stringify(data,null,2).slice(0,4200)}

ANÁLISE REQUERIDA:
1. 🎯 RESUMO EXECUTIVO (3 linhas)
2. 🔴 THREAT SCORE 0-100 + nível CRÍTICO/ALTO/MÉDIO/BAIXO
3. 🕵️ IOCs IDENTIFICADOS
4. 🕸️ CORRELAÇÕES (entidades relacionadas)
5. ⚔️ ATRIBUIÇÃO (APT, país, motivação se possível)
6. 🛡️ CONTRAMEDIDAS SOC recomendadas
7. 📋 PRÓXIMOS PASSOS de investigação
8. 🎯 CONCLUSÃO + risco final

Formato markdown, seja técnico e acionável.`
      );
      setAiOut(txt);
      addLog(`[AI] Análise concluída (${prov}/${model})`,"ok");
    }catch(e){
      setAiOut(`❌ Erro LLM: ${e.message}\n\nDados OSINT coletados com sucesso — revise acima.\nConfigure API key em ⚙ Configurações.`);
      addLog(`[AI] Erro: ${e.message}`,"crit");
    }
    setAiWait(false); setBusy(false);
    setMod("investigation");
  },[query,qtype,prov,model,collectOSINT,callLLM,addLog]);

  // ── AGENT RUN ───────────────────────────────────────────────────────
  const runAgent=useCallback(async(agId,task)=>{
    if(!task.trim()) return;
    const ag=AGENTS.find(a=>a.id===agId); if(!ag) return;
    setAgStatus(p=>({...p,[agId]:"running"}));
    addLog(`[${ag.name}] ${task}`,"info");
    try{
      const txt=await callLLM(
        `Você é o agente ${ag.name} do NEXUS CIOC.
Capabilities: ${ag.caps.join(", ")}
APIs: ${ag.apis.join(", ")}
TAREFA: ${task}
Retorne: 1)Ações executadas 2)Dados e análise 3)IOCs/evidências 4)Recomendações 5)STATUS:COMPLETO/PARCIAL/REQUER_HUMANO`,
        `Agente especializado: ${ag.name}. Seja autônomo, técnico e detalhado.`
      );
      setAgLogs(p=>({...p,[agId]:[{ts:new Date().toTimeString().slice(0,8),msg:txt},...(p[agId]||[]).slice(0,9)]}));
      addLog(`[${ag.name}] Concluído`,"ok");
    }catch(e){addLog(`[${ag.name}] Erro: ${e.message}`,"crit");}
    setAgStatus(p=>({...p,[agId]:"idle"}));
  },[callLLM,addLog]);

  // ── REPORT ──────────────────────────────────────────────────────────
  const genReport=async()=>{
    setRptBusy(true); setRptTxt("");
    const rTypes={executive:"executivo C-Level com métricas, tendências, KPIs e recomendações estratégicas",threat:"Threat Intelligence com IOCs, TTPs MITRE ATT&CK, atribuição APT",osint:"OSINT com entidades, correlações, grafos e evidências",incident:"Resposta a Incidente com timeline, impacto, contenção e lições"};
    try{
      const txt=await callLLM(
        `Gere relatório ${rTypes[rptType]} completo em português.
SISTEMA: NEXUS CIOC v3 | ${new Date().toLocaleString("pt-BR")}
Ameaças 24h: ${stats.total} | Críticas: ${stats.crit} | Bloqueadas: ${stats.blocked} (${(stats.blocked/stats.total*100).toFixed(1)}%)
IOCs: ${stats.iocs} | Top origens: ${[...new Set(threats.slice(0,8).map(t=>t.cc))].join(",")}
TTPs: ${[...new Set(threats.slice(0,8).map(t=>t.ttp))].join(",")} | LLM: ${prov}/${model}
Mapa: Leaflet ESRI Satellite | Aviões: OpenSky Network
Formato: markdown profissional com seções, tabelas e conclusões acionáveis.`,
        "NEXUS CIOC gerando relatório classificado para equipe SOC. Seja extremamente detalhado e profissional."
      );
      setRptTxt(txt);
      addLog(`[REPORT] ${rptType} gerado com ${prov}/${model}`,"ok");
    }catch(e){setRptTxt(`❌ Erro: ${e.message}\n\nConfigure API key em ⚙ Configurações.`);}
    setRptBusy(false);
  };

  const allCats=["Todos",...new Set(OSINT_APIS.map(a=>a.cat))];
  const filteredApis=OSINT_APIS.filter(a=>(apiCat==="Todos"||a.cat===apiCat)&&(!apiQ||a.name.toLowerCase().includes(apiQ.toLowerCase())||a.desc.toLowerCase().includes(apiQ.toLowerCase())));

  const NAVS=[
    {id:"dashboard",ic:"◈",lb:"DASHBOARD"},
    {id:"map",      ic:"◉",lb:"MAPA SATÉLITE"},
    {id:"search",   ic:"⊕",lb:"BUSCA OSINT"},
    {id:"investigation",ic:"⊛",lb:"INVESTIGAÇÃO IA"},
    {id:"agents",   ic:"◎",lb:"AGENTES AUTO"},
    {id:"alerts",   ic:"⚠",lb:"ALERTAS"},
    {id:"apis",     ic:"⊞",lb:"OSINT APIS"},
    {id:"reports",  ic:"≡",lb:"RELATÓRIOS IA"},
    {id:"tools",    ic:"⊗",lb:"FERRAMENTAS"},
    {id:"config",   ic:"⚙",lb:"CONFIG / KEYS"},
  ];

  return (
    <>
      <style>{CSS}</style>
      <div className="scanline"/>
      <div style={{height:"100vh",display:"flex",flexDirection:"column",overflow:"hidden"}} className="grid">

        {/* TOP BAR */}
        <div style={{background:"rgba(2,9,18,.98)",borderBottom:"1px solid #0d2545",padding:"0 16px",height:50,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0,zIndex:100}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:28,height:28,border:"2px solid #00d4ff",display:"flex",alignItems:"center",justifyContent:"center",transform:"rotate(45deg)"}}>
                <div style={{width:8,height:8,background:"#00d4ff",transform:"rotate(-45deg)"}}/>
              </div>
              <div>
                <div style={{fontFamily:"var(--fh)",fontSize:13,fontWeight:900,color:"#00d4ff",letterSpacing:".15em"}}>NEXUS CIOC</div>
                <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",letterSpacing:".15em"}}>CYBER INTELLIGENCE OPERATIONS CENTER v3</div>
              </div>
            </div>
            <div style={{width:1,height:26,background:"#0d2545"}}/>
            <span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.22)"}}>● LIVE</span>
            <span className="tag ap" style={{background:"rgba(255,0,64,.07)",color:"#ff0040",border:"1px solid rgba(255,0,64,.22)"}}>▲ {stats.crit} CRIT</span>
            <span className="tag" style={{background:"rgba(0,212,255,.07)",color:"#00d4ff",border:"1px solid rgba(0,212,255,.2)"}}>{prov.toUpperCase()} · {model.split("/").pop()?.split(":")[0].slice(0,18)}</span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:18}}>
            {[{l:"AMEAÇAS",v:stats.total.toLocaleString(),c:"#00d4ff"},{l:"IOCs",v:stats.iocs.toLocaleString(),c:"#ff6b35"},{l:"BLOQUEADOS",v:stats.blocked.toLocaleString(),c:"#00ff9d"},{l:"AGENTES",v:`${agActive.size}/${AGENTS.length}`,c:"#a78bfa"}].map(s=>(
              <div key={s.l} style={{textAlign:"center"}}>
                <div style={{fontFamily:"var(--fh)",fontSize:14,fontWeight:700,color:s.c}}>{s.v}</div>
                <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",letterSpacing:".1em"}}>{s.l}</div>
              </div>
            ))}
            <div style={{width:1,height:26,background:"#0d2545"}}/>
            <div style={{textAlign:"right"}}>
              <div style={{fontFamily:"var(--fm)",fontSize:14,color:"#00ff9d"}}>{time.toTimeString().slice(0,8)}</div>
              <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080"}}>{time.toLocaleDateString("pt-BR")} UTC-3</div>
            </div>
          </div>
        </div>

        <div style={{display:"flex",flex:1,overflow:"hidden"}}>
          {/* SIDEBAR */}
          <div style={{width:168,background:"rgba(6,13,31,.97)",borderRight:"1px solid #0d2545",display:"flex",flexDirection:"column",flexShrink:0}}>
            <div style={{flex:1,overflow:"auto"}} className="sb">
              {NAVS.map(n=>(
                <div key={n.id} className={`nav${mod===n.id?" on":""}`} onClick={()=>setMod(n.id)}>
                  <span style={{fontFamily:"var(--fm)",fontSize:13,width:15,textAlign:"center",flexShrink:0}}>{n.ic}</span>
                  <span>{n.lb}</span>
                  {n.id==="alerts"&&alerts.filter(a=>a.lvl==="CRÍTICO").length>0&&(
                    <span className="tag ap" style={{background:"rgba(255,0,64,.15)",color:"#ff0040",border:"1px solid rgba(255,0,64,.25)",marginLeft:"auto",fontSize:8,padding:"1px 5px"}}>{alerts.filter(a=>a.lvl==="CRÍTICO").length}</span>
                  )}
                </div>
              ))}
            </div>
            <div style={{padding:"10px 12px",borderTop:"1px solid #0d2545"}}>
              {[{l:"CPU",v:38,c:"#00ff9d"},{l:"MEM",v:71,c:"#f59e0b"},{l:"NET",v:88,c:"#00d4ff"}].map(s=>(
                <div key={s.l} style={{marginBottom:5}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                    <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080"}}>{s.l}</span>
                    <span style={{fontFamily:"var(--fm)",fontSize:8,color:s.c}}>{s.v}%</span>
                  </div>
                  <div className="bar"><div className="bf" style={{width:`${s.v}%`,background:s.c}}/></div>
                </div>
              ))}
            </div>
          </div>

          {/* MAIN CONTENT */}
          <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>

            {/* ── DASHBOARD ── */}
            {mod==="dashboard"&&(
              <div style={{flex:1,overflow:"auto",padding:14}} className="sb">
                <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:14}}>
                  {[{l:"AMEAÇAS 24H",v:stats.total,c:"#ff0040",ic:"▲"},{l:"IOCs ATIVOS",v:stats.iocs,c:"#ff6b35",ic:"◎"},{l:"BLOQUEADOS",v:stats.blocked,c:"#00ff9d",ic:"⊗"},{l:"CRÍTICOS",v:stats.crit,c:"#f59e0b",ic:"⚠"},{l:"AGENTES RUN",v:Object.values(agStatus).filter(s=>s==="running").length,c:"#a78bfa",ic:"◈"}].map(s=>(
                    <div key={s.l} className="pnl" style={{padding:14}}>
                      <div style={{display:"flex",justifyContent:"space-between"}}>
                        <div>
                          <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",marginBottom:6,letterSpacing:".08em"}}>{s.l}</div>
                          <div style={{fontFamily:"var(--fh)",fontSize:22,fontWeight:700,color:s.c}}>{s.v.toLocaleString()}</div>
                        </div>
                        <span style={{fontSize:22,color:s.c,opacity:.2}}>{s.ic}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"180px 1fr 200px",gap:12,marginBottom:12}}>
                  <div className="pnl" style={{padding:12,display:"flex",flexDirection:"column",alignItems:"center",gap:10}}>
                    <div className="hdr" style={{width:"100%",padding:"0 0 8px 0",margin:0,border:"none",borderBottom:"1px solid #0d2545"}}>◉ RADAR</div>
                    <Radar/>
                    <div style={{width:"100%"}}>
                      {Object.entries(LVLS).map(([l,c])=>(
                        <div key={l} style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                          <div style={{width:5,height:5,borderRadius:"50%",background:c,flexShrink:0}}/>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",flex:1}}>{l}</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:c}}>{threats.filter(t=>t.lvl===l).length}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pnl" style={{overflow:"hidden",display:"flex",flexDirection:"column"}}>
                    <div className="hdr">▶ THREAT FEED — TEMPO REAL</div>
                    <div style={{flex:1,overflow:"auto"}} className="sb">
                      {threats.slice(0,25).map((t,i)=>(
                        <div key={t.id} className={i===0?"af":""} style={{padding:"5px 14px",borderBottom:"1px solid rgba(13,37,69,.35)",display:"flex",alignItems:"center",gap:10}}>
                          <div style={{width:5,height:5,borderRadius:"50%",background:LVLS[t.lvl],flexShrink:0}} className={t.lvl==="CRÍTICO"?"ap":""}/>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",width:54,flexShrink:0}}>{TS(t.ts)}</span>
                          <span className="tag" style={{background:"rgba(255,107,53,.09)",color:"#ff6b35",border:"1px solid rgba(255,107,53,.18)",minWidth:78,textAlign:"center"}}>{t.type}</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:9,color:"#c8d8f0",flex:1}}>{t.src} → {t.dst}</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",flexShrink:0}}>{t.cc}</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",flexShrink:0}}>:{t.port}</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#a78bfa",flexShrink:0}}>{t.ttp}</span>
                          <span className="tag" style={{background:`${LVLS[t.lvl]}12`,color:LVLS[t.lvl],border:`1px solid ${LVLS[t.lvl]}28`,minWidth:50,textAlign:"center"}}>{t.lvl}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="pnl" style={{display:"flex",flexDirection:"column"}}>
                    <div className="hdr">■ TOP ORIGENS</div>
                    <div style={{padding:"10px 12px",flex:1}}>
                      {Object.entries(threats.reduce((a,t)=>{a[t.cc]=(a[t.cc]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([cc,n])=>(
                        <div key={cc} style={{marginBottom:8}}>
                          <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                            <span style={{fontFamily:"var(--fm)",fontSize:9,color:"#c8d8f0"}}>{(COUNTRIES[cc]||cc).slice(0,14)}</span>
                            <span style={{fontFamily:"var(--fm)",fontSize:9,color:"#00d4ff"}}>{n}</span>
                          </div>
                          <div className="bar"><div className="bf" style={{width:`${(n/threats.length)*100}%`,background:"#00d4ff"}}/></div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div className="pnl" style={{display:"flex",flexDirection:"column"}}>
                    <div className="hdr">■ LOG SISTEMA</div>
                    <div style={{flex:1,maxHeight:150,overflow:"auto",padding:"8px 14px"}} className="sb">
                      {sysLogs.slice(0,30).map((l,i)=><div key={i} style={{fontFamily:"var(--fm)",fontSize:9,marginBottom:3,display:"flex",gap:8,color:logC(l.t)}}><span style={{color:"#2a4060",flexShrink:0}}>[{l.ts}]</span><span>{l.msg}</span></div>)}
                    </div>
                  </div>
                  <div className="pnl" style={{display:"flex",flexDirection:"column"}}>
                    <div className="hdr">◈ AGENTES STATUS</div>
                    <div style={{padding:"8px 14px",flex:1}}>
                      {AGENTS.map(a=>(
                        <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"5px 0",borderBottom:"1px solid rgba(13,37,69,.3)"}}>
                          <span style={{color:a.color,fontSize:11,flexShrink:0}}>{a.icon}</span>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#c8d8f0"}}>{a.name}</div>
                            <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{agLogs[a.id]?.[0]?.msg?.slice(0,42)||"idle"}</div>
                          </div>
                          <span className={`tag${agStatus[a.id]==="running"?" ap":""}`} style={{background:agStatus[a.id]==="running"?`${a.color}14`:"transparent",color:agStatus[a.id]==="running"?a.color:"#4a6080",border:`1px solid ${agStatus[a.id]==="running"?a.color+"30":"#0d2545"}`,fontSize:7,flexShrink:0}}>
                            {agStatus[a.id]==="running"?"● RUN":"IDLE"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── MAP (REAL LEAFLET) ── */}
            {mod==="map"&&<MapView threats={threats} addLog={addLog}/>}

            {/* ── SEARCH ── */}
            {mod==="search"&&(
              <div style={{flex:1,overflow:"auto",padding:20}} className="sb">
                <div style={{maxWidth:860,margin:"0 auto"}}>
                  <div style={{fontFamily:"var(--fh)",fontSize:15,color:"#00d4ff",marginBottom:4,letterSpacing:".1em"}}>⊕ INVESTIGAÇÃO OSINT AUTÔNOMA COM IA REAL</div>
                  <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",marginBottom:18}}>{OSINT_APIS.filter(a=>a.noKey).length} APIs sem key · chamadas reais ao browser · LLM {prov}/{model.split("/").pop()?.split(":")[0]}</div>
                  <div className="pnl" style={{padding:18,marginBottom:16}}>
                    <div style={{display:"flex",gap:8,marginBottom:10}}>
                      <input className="inp" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&investigate()}
                        placeholder="IP · Domínio · Email · Hash MD5/SHA256 · Username · CNPJ · CEP · URL..."
                        style={{flex:1,fontSize:12}}/>
                      <select className="sel" value={qtype} onChange={e=>setQtype(e.target.value)}>
                        <option value="auto">AUTO-DETECT</option>
                        <option value="ip">IP Address</option>
                        <option value="domain">Domínio</option>
                        <option value="email">Email</option>
                        <option value="hash">Hash MD5/SHA256</option>
                        <option value="username">Username</option>
                        <option value="cnpj">CNPJ</option>
                        <option value="cep">CEP</option>
                        <option value="url">URL</option>
                      </select>
                      <button className="btn g" onClick={investigate} disabled={busy} style={{minWidth:130}}>
                        {busy?<span className="as" style={{display:"inline-block",marginRight:5}}>⟳</span>:"⊕ "}
                        {busy?"COLETANDO...":"INVESTIGAR"}
                      </button>
                    </div>
                    <div style={{display:"flex",gap:6,marginBottom:10,flexWrap:"wrap"}}>
                      <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",alignSelf:"center"}}>EX:</span>
                      {["8.8.8.8","github.com","test@protonmail.com","d41d8cd98f00b204e9800998ecf8427e","torvalds","11222333000181","01310100"].map(ex=>(
                        <span key={ex} onClick={()=>setQuery(ex)} className="tag" style={{background:"rgba(0,212,255,.04)",color:"#4a6080",border:"1px solid #0d2545",cursor:"pointer",fontSize:8}}>{ex}</span>
                      ))}
                    </div>
                    <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                      <select className="sel" value={prov} onChange={e=>{setProv(e.target.value);setModel(LLM_PROVIDERS[e.target.value].models[0].id)}}>
                        {Object.entries(LLM_PROVIDERS).map(([k,v])=><option key={k} value={k}>🟢 {v.name} — {v.speed}</option>)}
                      </select>
                      <select className="sel" style={{flex:1}} value={model} onChange={e=>setModel(e.target.value)}>
                        {(LLM_PROVIDERS[prov]?.models||[]).map(m=><option key={m.id} value={m.id}>{m.free?"[FREE] ":""}{m.lb} · {m.ctx}</option>)}
                      </select>
                      {keys[prov]
                        ?<span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.2)",fontSize:8}}>● KEY OK</span>
                        :<span className="tag" style={{background:"rgba(245,158,11,.07)",color:"#f59e0b",border:"1px solid rgba(245,158,11,.2)",fontSize:8,cursor:"pointer"}} onClick={()=>setMod("config")}>⚠ SEM KEY → Config</span>
                      }
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
                    {[
                      {ic:"◎",t:"IP & Redes",d:"ip-api.com, ipwhois, Shodan InternetDB, BGPView, RDAP, ip.sb — sem key. AbuseIPDB, GreyNoise, Shodan, VirusTotal com key.",c:"#00d4ff"},
                      {ic:"◈",t:"Domínios & DNS",d:"crt.sh, HackerTarget (subdomínios, DNS, reverse IP), Wayback CDX — sem key. SecurityTrails, URLScan, VirusTotal com key.",c:"#00ff9d"},
                      {ic:"⊕",t:"Email & Identidade",d:"emailrep.io — sem key. HaveIBeenPwned, Hunter.io com key. Gravatar, Keybase sem key.",c:"#f59e0b"},
                      {ic:"⊗",t:"Hashes & Malware",d:"ThreatFox, MalwareBazaar, URLHaus — todos sem key. VirusTotal análise completa com key.",c:"#ff6b35"},
                      {ic:"⊞",t:"CNPJ / CEP / BR",d:"BrasilAPI + ReceitaWS — sem key, dados Receita Federal. ViaCEP e BrasilAPI CEP sem key.",c:"#a78bfa"},
                      {ic:"⚠",t:"Usernames & Perfis",d:"GitHub API (60/hora sem key), Keybase (sem key). Para 300+ sites: Sherlock via CLI.",c:"#ff0040"},
                      {ic:"◉",t:"Dark Web & Leaks",d:"Psbdmp pastes sem key. IntelX free 10/dia. ThreatFox IOCs sem key.",c:"#06b6d4"},
                      {ic:"▲",t:"Blockchain & Cripto",d:"Blockchain.info BTC sem key. Etherscan ETH com key grátis. CoinGecko preços sem key.",c:"#84cc16"},
                      {ic:"≡",t:"CVEs & Exploits",d:"NVD NIST sem key — banco CVEs oficial NIST. OSV.dev open source. Shodan CVEs com key.",c:"#f97316"},
                    ].map(c=>(
                      <div key={c.t} className="pnl" style={{padding:14}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><span style={{color:c.c,fontSize:15}}>{c.ic}</span><span style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0"}}>{c.t}</span></div>
                        <div style={{fontFamily:"var(--fb)",fontSize:11,color:"#4a6080",lineHeight:1.5}}>{c.d}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── INVESTIGATION ── */}
            {mod==="investigation"&&(
              <div style={{flex:1,overflow:"hidden",display:"flex"}}>
                {!result?(
                  <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12}}>
                    <div style={{fontFamily:"var(--fm)",fontSize:12,color:"#4a6080"}}>Nenhuma investigação ativa</div>
                    <button className="btn g" onClick={()=>setMod("search")}>⊕ INICIAR BUSCA OSINT</button>
                  </div>
                ):(
                  <div style={{flex:1,overflow:"auto",padding:14}} className="sb">
                    <div className="pnl" style={{padding:14,marginBottom:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                        <div>
                          <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",marginBottom:3}}>ALVO · {new Date().toLocaleString("pt-BR")}</div>
                          <div style={{fontFamily:"var(--fh)",fontSize:16,color:"#00d4ff"}}>{result.q}</div>
                          <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",marginTop:2}}>{prov}/{model.split("/").pop()?.split(":")[0]}</div>
                        </div>
                        <div style={{display:"flex",gap:8}}>
                          <span className="tag" style={{background:"rgba(0,255,157,.08)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.2)",fontSize:11,padding:"5px 14px"}}>{result.type.toUpperCase()}</span>
                          <button className="btn" onClick={()=>setMod("search")}>↩ NOVA BUSCA</button>
                        </div>
                      </div>
                      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                        {Object.entries(result.data).slice(0,8).map(([k,v])=>(
                          <div key={k} style={{background:"#0a1528",padding:10,borderRadius:2,border:"1px solid #0d2545"}}>
                            <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginBottom:3,textTransform:"uppercase"}}>{k.replace(/_/g," ")}</div>
                            <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#c8d8f0",wordBreak:"break-all"}}>{v&&typeof v==="object"?JSON.stringify(v).slice(0,60)+"...":String(v||"").slice(0,60)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                      <div className="pnl" style={{height:295,display:"flex",flexDirection:"column"}}>
                        <div className="hdr">⊛ GRAFO DE CORRELAÇÕES</div>
                        <div style={{flex:1}}><Graph nodes={graph.nodes} edges={graph.edges} onSel={n=>addLog(`[GRAPH] ${n.label} [${n.type}]`,"info")}/></div>
                      </div>
                      <div className="pnl" style={{height:295,display:"flex",flexDirection:"column"}}>
                        <div className="hdr">■ DADOS BRUTOS (APIs reais)</div>
                        <div style={{flex:1,overflow:"auto",padding:10}} className="sb">
                          <pre style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",whiteSpace:"pre-wrap",lineHeight:1.6}}>{JSON.stringify(result.data,null,2).slice(0,3000)}</pre>
                        </div>
                      </div>
                    </div>
                    <div className="pnl gc" style={{display:"flex",flexDirection:"column"}}>
                      <div className="hdr" style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                        <div style={{display:"flex",alignItems:"center",gap:10}}>
                          <span style={{color:"#00ff9d"}}>▶ ANÁLISE IA — {prov.toUpperCase()} / {model.split("/").pop()?.split(":")[0]}</span>
                          {aiWait&&<div className="as" style={{width:10,height:10,border:"1.5px solid #00ff9d",borderTopColor:"transparent",borderRadius:"50%"}}/>}
                        </div>
                        {!aiWait&&aiOut&&<button className="btn g" style={{fontSize:8}} onClick={()=>navigator.clipboard?.writeText(aiOut)}>⊕ COPIAR</button>}
                      </div>
                      <div style={{padding:14,maxHeight:500,overflow:"auto"}} className="sb">
                        {aiWait?<div style={{fontFamily:"var(--fm)",fontSize:11,color:"#4a6080"}}>Analisando... <span className="ab">_</span></div>
                          :<pre style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0",whiteSpace:"pre-wrap",lineHeight:1.8}}>{aiOut}</pre>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── AGENTS ── */}
            {mod==="agents"&&(
              <div style={{flex:1,overflow:"auto",padding:14}} className="sb">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                  <div>
                    <div style={{fontFamily:"var(--fh)",fontSize:14,color:"#00d4ff",letterSpacing:".1em"}}>◈ AGENTES AUTÔNOMOS INVESTIGATIVOS</div>
                    <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",marginTop:3}}>Chamadas LLM reais · {prov}/{model.split("/").pop()?.split(":")[0]} · {agActive.size}/{AGENTS.length} ativos</div>
                  </div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  {AGENTS.map(agent=>(
                    <AgentCard key={agent.id} agent={agent} status={agStatus[agent.id]} logs={agLogs[agent.id]}
                      isActive={agActive.has(agent.id)}
                      onToggle={()=>setAgActive(p=>{const n=new Set(p);agActive.has(agent.id)?n.delete(agent.id):n.add(agent.id);return n;})}
                      onRun={runAgent}/>
                  ))}
                </div>
              </div>
            )}

            {/* ── ALERTS ── */}
            {mod==="alerts"&&(
              <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
                <div style={{padding:"8px 14px",borderBottom:"1px solid #0d2545",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
                  <span style={{fontFamily:"var(--fm)",fontSize:10,color:"#00d4ff",letterSpacing:".12em"}}>⚠ CENTRAL DE ALERTAS — {alerts.length} ATIVOS</span>
                  <div style={{display:"flex",gap:6}}>
                    {Object.entries(LVLS).map(([l,c])=><span key={l} className="tag" style={{background:`${c}10`,color:c,border:`1px solid ${c}28`,fontSize:8}}>{alerts.filter(a=>a.lvl===l).length} {l}</span>)}
                    <button className="btn r" style={{fontSize:8}} onClick={()=>setAlerts([])}>LIMPAR</button>
                  </div>
                </div>
                <div style={{flex:1,overflow:"auto"}} className="sb">
                  {!alerts.length&&<div style={{padding:40,textAlign:"center",fontFamily:"var(--fm)",fontSize:11,color:"#4a6080"}}>Monitorando... <span className="ab">_</span></div>}
                  {alerts.map((a,i)=>(
                    <div key={a.id} className={i===0?"af":""} style={{padding:"10px 14px",borderBottom:"1px solid #0d2545",background:a.lvl==="CRÍTICO"?"rgba(255,0,64,.025)":"transparent",display:"flex",alignItems:"center",gap:12}}>
                      <div style={{width:7,height:7,borderRadius:"50%",background:LVLS[a.lvl],flexShrink:0}} className={a.lvl==="CRÍTICO"?"ap":""}/>
                      <span className="tag" style={{background:`${LVLS[a.lvl]}10`,color:LVLS[a.lvl],border:`1px solid ${LVLS[a.lvl]}28`,minWidth:62,textAlign:"center"}}>{a.lvl}</span>
                      <span style={{fontFamily:"var(--fm)",fontSize:8,color:"#4a6080",width:72,flexShrink:0}}>{TS(a.ts)}</span>
                      <span style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0",flex:1}}>{a.msg}</span>
                      <button className="btn" style={{fontSize:8}} onClick={()=>{const ip=a.msg.match(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)?.[0];if(ip){setQuery(ip);setMod("search");}}}>INVESTIGAR</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── APIS ── */}
            {mod==="apis"&&(
              <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>
                <div style={{padding:"8px 14px",borderBottom:"1px solid #0d2545",display:"flex",gap:10,alignItems:"center",flexShrink:0}}>
                  <span style={{fontFamily:"var(--fm)",fontSize:10,color:"#00d4ff",letterSpacing:".1em",whiteSpace:"nowrap"}}>⊞ {OSINT_APIS.length} APIs OSINT REAIS</span>
                  <input className="inp" style={{maxWidth:220,fontSize:10,padding:"5px 8px"}} placeholder="Buscar..." value={apiQ} onChange={e=>setApiQ(e.target.value)}/>
                  <select className="sel" value={apiCat} onChange={e=>setApiCat(e.target.value)}>
                    {allCats.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                  <span style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",whiteSpace:"nowrap"}}>{filteredApis.filter(a=>a.noKey).length} sem key · {filteredApis.length} total</span>
                </div>
                <div style={{flex:1,overflow:"auto",padding:12}} className="sb">
                  <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                    {filteredApis.map((a,i)=>(
                      <div key={i} className="pnl" style={{padding:10}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
                          <div style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0",flex:1,lineHeight:1.3}}>{a.name}</div>
                          {a.noKey?<span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.18)",fontSize:7,flexShrink:0,marginLeft:4}}>SEM KEY</span>
                            :<span className="tag" style={{background:"rgba(0,212,255,.07)",color:"#00d4ff",border:"1px solid rgba(0,212,255,.18)",fontSize:7,flexShrink:0,marginLeft:4}}>FREE</span>}
                        </div>
                        <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginBottom:4,wordBreak:"break-all"}}>{a.url?.replace("{ip}","x.x.x.x").replace("{domain}","domain.com").replace("{email}","user@mail.com").slice(0,55)}</div>
                        <div style={{fontFamily:"var(--fb)",fontSize:10,color:"#2a4060",marginBottom:5,lineHeight:1.3}}>{a.desc}</div>
                        <span className="tag" style={{background:"rgba(0,212,255,.04)",color:"#2a4060",border:"1px solid #0d2545",fontSize:7}}>{a.cat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── REPORTS ── */}
            {mod==="reports"&&(
              <div style={{flex:1,overflow:"auto",padding:18}} className="sb">
                <div style={{maxWidth:900,margin:"0 auto"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
                    <div>
                      <div style={{fontFamily:"var(--fh)",fontSize:14,color:"#00d4ff",letterSpacing:".1em"}}>≡ RELATÓRIOS IA — GERAÇÃO AUTOMÁTICA</div>
                      <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",marginTop:3}}>{prov}/{model.split("/").pop()?.split(":")[0]} · Markdown · exportável</div>
                    </div>
                    <div style={{display:"flex",gap:8,alignItems:"center"}}>
                      <select className="sel" value={rptType} onChange={e=>setRptType(e.target.value)}>
                        <option value="executive">Executivo C-Level</option>
                        <option value="threat">Threat Intelligence</option>
                        <option value="osint">OSINT Investigation</option>
                        <option value="incident">Incident Response</option>
                      </select>
                      <button className="btn g" onClick={genReport} disabled={rptBusy} style={{minWidth:150}}>
                        {rptBusy?<span className="as" style={{display:"inline-block",marginRight:4}}>⟳</span>:"≡ "}
                        {rptBusy?"GERANDO IA...":"GERAR RELATÓRIO"}
                      </button>
                    </div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:16}}>
                    {[{k:"executive",t:"Executivo",d:"Métricas, KPIs e recomendações estratégicas",c:"#00d4ff"},{k:"threat",t:"Threat Intel",d:"IOCs, TTPs MITRE ATT&CK, atribuição APT",c:"#ff0040"},{k:"osint",t:"OSINT",d:"Entidades, correlações e evidências",c:"#00ff9d"},{k:"incident",t:"IR Report",d:"Timeline, impacto e contenção",c:"#f59e0b"}].map(r=>(
                      <div key={r.k} className="pnl" style={{padding:12,cursor:"pointer",border:`1px solid ${rptType===r.k?r.c+"35":"#0d2545"}`}} onClick={()=>setRptType(r.k)}>
                        <div style={{fontFamily:"var(--fm)",fontSize:9,color:r.c,marginBottom:5}}>{r.t}</div>
                        <div style={{fontFamily:"var(--fb)",fontSize:11,color:"#4a6080",lineHeight:1.4,marginBottom:8}}>{r.d}</div>
                        <span className="tag" style={{background:`${r.c}0c`,color:r.c,border:`1px solid ${r.c}22`,fontSize:7}}>{rptType===r.k?"● SELECIONADO":"SELECIONAR"}</span>
                      </div>
                    ))}
                  </div>
                  {rptTxt&&(
                    <div className="pnl gc">
                      <div className="hdr" style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span>▶ RELATÓRIO — {new Date().toLocaleString("pt-BR")}</span>
                        <div style={{display:"flex",gap:6}}>
                          <button className="btn g" style={{fontSize:8}} onClick={()=>navigator.clipboard?.writeText(rptTxt)}>⊕ COPIAR MD</button>
                          <button className="btn" style={{fontSize:8}} onClick={()=>{const a=document.createElement("a");a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(rptTxt);a.download=`nexus-report-${rptType}.md`;a.click();}}>↓ BAIXAR</button>
                        </div>
                      </div>
                      <div style={{padding:14,maxHeight:600,overflow:"auto"}} className="sb">
                        <pre style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0",whiteSpace:"pre-wrap",lineHeight:1.8}}>{rptTxt}</pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TOOLS ── */}
            {mod==="tools"&&(
              <div style={{flex:1,overflow:"auto",padding:18}} className="sb">
                <div style={{maxWidth:920,margin:"0 auto"}}>
                  <div style={{fontFamily:"var(--fh)",fontSize:14,color:"#00d4ff",letterSpacing:".1em",marginBottom:16}}>⊗ FERRAMENTAS OSINT & CYBER — KALI LINUX</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}>
                    {[
                      {t:"Sherlock",d:"Username em 300+ plataformas",cmd:"pip install sherlock-project\nsherlock alvo --output result.csv",c:"#00d4ff"},
                      {t:"Maigret",d:"OSINT avançado de usernames + fotos",cmd:"pip install maigret\nmaigret alvo --all-sites",c:"#00ff9d"},
                      {t:"SpiderFoot HX",d:"200+ módulos OSINT com UI web",cmd:"git clone https://github.com/smicallef/spiderfoot\npip3 install -r requirements.txt\npython3 sf.py -l 127.0.0.1:5001",c:"#f59e0b"},
                      {t:"theHarvester",d:"Emails, subdomínios, hosts de fontes públicas",cmd:"theHarvester -d target.com -b all -f out.html",c:"#ff6b35"},
                      {t:"Amass",d:"Enumeração DNS + mapeamento de superfície",cmd:"amass enum -d target.com -o out.txt -brute",c:"#a78bfa"},
                      {t:"Subfinder",d:"Subdomínios passivos multi-fonte",cmd:"subfinder -d target.com -o subs.txt -all",c:"#ff0040"},
                      {t:"Nuclei",d:"Scanner vuln com templates customizáveis",cmd:"nuclei -u https://target.com -t templates/ -severity critical,high",c:"#06b6d4"},
                      {t:"Holehe",d:"Email registrado em 120+ sites",cmd:"pip install holehe\nholehe user@email.com",c:"#84cc16"},
                      {t:"GHunt",d:"Investigação de contas Google via email",cmd:"pip install ghunt\nghunt email user@gmail.com",c:"#f97316"},
                      {t:"Photon",d:"Web crawler OSINT rápido multi-thread",cmd:"pip install photon-osint\nphoton -u https://target.com -l 3 -t 10",c:"#00d4ff"},
                      {t:"FFUF",d:"Web fuzzing ultra-rápido de endpoints",cmd:"ffuf -u https://target/FUZZ -w wordlist.txt -mc 200",c:"#00ff9d"},
                      {t:"Nmap + NSE",d:"Port scan + detecção de vuln com scripts",cmd:"nmap -sV -sC -O --script vuln,discovery,auth target",c:"#ff6b35"},
                      {t:"Recon-ng",d:"Framework reconhecimento modular",cmd:"recon-ng -w workspace\nmodules search discovery",c:"#a78bfa"},
                      {t:"Maltego CE",d:"Visualização de grafos de inteligência",cmd:"sudo apt install maltego\nmaltego",c:"#ff0040"},
                      {t:"WhatWeb",d:"Fingerprinting tecnologias web",cmd:"whatweb -v -a 3 https://target.com",c:"#06b6d4"},
                      {t:"Exiftool",d:"Metadados de documentos e imagens",cmd:"exiftool -a -u -g1 arquivo.pdf\nexiftool -r /pasta/*.jpg",c:"#84cc16"},
                      {t:"Metagoofil",d:"Extração metadados documentos públicos",cmd:"metagoofil -d target.com -t pdf,doc,xlsx -n 20",c:"#f97316"},
                      {t:"Ollama (LLM local)",d:"Llama/Mistral/DeepSeek 100% grátis offline",cmd:"curl -fsSL https://ollama.ai/install.sh | sh\nollama pull llama3.3\nollama serve",c:"#00d4ff"},
                    ].map(tool=>(
                      <div key={tool.t} className="pnl" style={{padding:14}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                          <span style={{color:tool.c,fontSize:11}}>▶</span>
                          <span style={{fontFamily:"var(--fm)",fontSize:10,color:"#c8d8f0"}}>{tool.t}</span>
                        </div>
                        <div style={{fontFamily:"var(--fb)",fontSize:11,color:"#4a6080",lineHeight:1.4,marginBottom:8}}>{tool.d}</div>
                        <pre style={{background:"#020912",padding:"7px 9px",borderRadius:2,border:"1px solid #0d2545",fontFamily:"var(--fm)",fontSize:8,color:tool.c,whiteSpace:"pre-wrap",lineHeight:1.7}}>{tool.cmd}</pre>
                      </div>
                    ))}
                  </div>
                  <div className="pnl" style={{padding:14}}>
                    <div style={{fontFamily:"var(--fm)",fontSize:10,color:"#00d4ff",marginBottom:10,letterSpacing:".1em"}}>▶ SETUP COMPLETO KALI LINUX + NEXUS CIOC v3</div>
                    <pre style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",lineHeight:2,whiteSpace:"pre-wrap"}}>{`sudo apt update && sudo apt upgrade -y
sudo apt install -y nmap amass recon-ng maltego theharvester exiftool whatweb golang-go

# Python tools OSINT
pip install sherlock-project maigret holehe photon-osint metagoofil ghunt --break-system-packages

# Go tools (subfinder, nuclei, ffuf)
go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest
go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest
go install github.com/ffuf/ffuf/v2@latest
export PATH=$PATH:$(go env GOPATH)/bin

# Ollama (LLM local — 100% grátis, sem internet após download)
curl -fsSL https://ollama.ai/install.sh | sh
ollama pull llama3.3:latest        # Melhor modelo grátis (70B)
ollama pull mistral:latest         # Leve e rápido (7B)
ollama pull deepseek-r1:latest     # Raciocínio avançado
ollama pull qwen2.5:72b            # Alternativa excelente
ollama serve                       # API em http://localhost:11434

# Node.js para frontend NEXUS CIOC v3
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc && nvm install 20 && nvm use 20
npx create-react-app nexus-cioc --template cra-template
cd nexus-cioc
cp ~/nexus-cioc-v3.jsx src/App.jsx
npm start     # Abre http://localhost:3000
# No Config: selecione Ollama + URL http://localhost:11434
# Mapa: aba 'MAPA SATÉLITE' carrega Leaflet + ESRI automaticamente`}</pre>
                  </div>
                </div>
              </div>
            )}

            {/* ── CONFIG ── */}
            {mod==="config"&&(
              <div style={{flex:1,overflow:"auto",padding:18}} className="sb">
                <div style={{maxWidth:920,margin:"0 auto"}}>
                  <div style={{fontFamily:"var(--fh)",fontSize:14,color:"#00d4ff",letterSpacing:".1em",marginBottom:4}}>⚙ CONFIGURAÇÕES — LLM PROVIDERS & API KEYS</div>
                  <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#4a6080",marginBottom:18}}>Keys armazenadas em sessionStorage (apenas na sessão atual). Sem envio a servidores externos.</div>
                  <div className="pnl" style={{marginBottom:14}}>
                    <div className="hdr">🤖 LLM PROVIDERS GRATUITOS</div>
                    <div style={{padding:14}}>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                        {Object.entries(LLM_PROVIDERS).map(([k,p])=>(
                          <div key={k} style={{background:"#0a1528",padding:12,borderRadius:2,border:`1px solid ${prov===k?p.color+"40":"#0d2545"}`}}>
                            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                              <div style={{width:8,height:8,borderRadius:"50%",background:p.color}}/>
                              <span style={{fontFamily:"var(--fm)",fontSize:11,color:"#c8d8f0"}}>{p.name}</span>
                              <span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.18)",fontSize:7}}>GRÁTIS</span>
                              <span className="tag" style={{background:"rgba(0,212,255,.05)",color:"#00d4ff",border:"1px solid #0d2545",fontSize:7}}>{p.speed}</span>
                              <a href={p.keyUrl} target="_blank" rel="noopener" style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginLeft:"auto",textDecoration:"none"}}>→ obter key</a>
                            </div>
                            <input className="inp" type="password" style={{fontSize:10,padding:"6px 10px",marginBottom:8}}
                              placeholder={k==="ollama"?"URL Ollama local (http://localhost:11434)":"Cole sua API Key aqui..."}
                              value={keys[k==="ollama"?"ollama_url":k]||""}
                              onChange={e=>setKeys(prev=>({...prev,[k==="ollama"?"ollama_url":k]:e.target.value}))}/>
                            <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                              {p.models.map(m=>(
                                <span key={m.id} className="tag" style={{background:m.free?"rgba(0,255,157,.05)":"rgba(74,96,128,.07)",color:m.free?"#00ff9d":"#4a6080",border:`1px solid ${m.free?"rgba(0,255,157,.14)":"#0d2545"}`,fontSize:7,cursor:"pointer"}}
                                  onClick={()=>{setProv(k);setModel(m.id);}}>
                                  {m.lb.slice(0,20)}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="pnl" style={{marginBottom:14}}>
                    <div className="hdr">🔍 OSINT API KEYS (opcionais — ampliam resultados)</div>
                    <div style={{padding:14}}>
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                        {[
                          {k:"virustotal",    l:"VirusTotal",       i:"500/dia · virustotal.com/gui/user/apikey"},
                          {k:"shodan",        l:"Shodan",           i:"100/mês · account.shodan.io"},
                          {k:"abuseipdb",     l:"AbuseIPDB",        i:"1000/dia · abuseipdb.com/account/api"},
                          {k:"greynoise",     l:"GreyNoise",        i:"Community free · viz.greynoise.io/account"},
                          {k:"securitytrails",l:"SecurityTrails",   i:"50/mês · securitytrails.com/app/account"},
                          {k:"urlscan",       l:"URLScan.io",       i:"5000/mês · urlscan.io/user/profile/"},
                          {k:"haveibeenpwned",l:"HaveIBeenPwned",   i:"$3.50/mês · haveibeenpwned.com/API/Key"},
                          {k:"censys_id",     l:"Censys ID",        i:"250/mês · search.censys.io/account/api"},
                          {k:"censys_secret", l:"Censys Secret",   i:"par com o ID acima"},
                          {k:"ipinfo",        l:"IPinfo.io",        i:"50k/mês · ipinfo.io/account"},
                          {k:"binaryedge",    l:"BinaryEdge",       i:"250/mês · app.binaryedge.io/settings"},
                          {k:"otx",           l:"AlienVault OTX",   i:"Grátis com conta · otx.alienvault.com"},
                          {k:"fullhunt",      l:"FullHunt",         i:"20/dia · fullhunt.io/user/api"},
                          {k:"etherscan",     l:"Etherscan",        i:"100k/dia · etherscan.io/myapikey"},
                          {k:"criminalip",    l:"Criminal IP",      i:"50 free · criminalip.io/mypage"},
                        ].map(item=>(
                          <div key={item.k} style={{background:"#0a1528",padding:9,borderRadius:2,border:"1px solid #0d2545"}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                              <span style={{fontFamily:"var(--fm)",fontSize:9,color:"#c8d8f0"}}>{item.l}</span>
                              {keys[item.k]&&<div style={{width:5,height:5,borderRadius:"50%",background:"#00ff9d",flexShrink:0}}/>}
                            </div>
                            <input className="inp" type="password" style={{fontSize:9,padding:"4px 8px",marginBottom:3}}
                              placeholder="API Key..." value={keys[item.k]||""}
                              onChange={e=>setKeys(p=>({...p,[item.k]:e.target.value}))}/>
                            <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#2a4060"}}>{item.i}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:8}}>
                    <button className="btn g" onClick={()=>{try{sessionStorage.setItem("nx3_keys",JSON.stringify(keys));addLog("[CONFIG] Keys salvas na sessão","ok");}catch(e){}}}>⊕ SALVAR SESSÃO</button>
                    <button className="btn" onClick={()=>{try{const s=sessionStorage.getItem("nx3_keys");if(s){setKeys(JSON.parse(s));addLog("[CONFIG] Keys restauradas","ok");}}catch(e){}}}>↺ RESTAURAR</button>
                    <button className="btn r" onClick={()=>{setKeys({});sessionStorage.removeItem("nx3_keys");addLog("[CONFIG] Keys apagadas","warn");}}>⊗ LIMPAR TUDO</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANEL */}
          <div style={{width:198,background:"rgba(6,13,31,.97)",borderLeft:"1px solid #0d2545",display:"flex",flexDirection:"column",flexShrink:0,overflow:"hidden"}}>
            <div className="hdr">▶ ALERTAS LIVE</div>
            <div style={{flex:1,overflow:"auto"}} className="sb">
              {!alerts.length&&<div style={{padding:14,fontFamily:"var(--fm)",fontSize:8,color:"#2a4060",textAlign:"center"}}>Monitorando... <span className="ab">_</span></div>}
              {alerts.slice(0,20).map((a,i)=>(
                <div key={a.id} className={i===0?"af":""} style={{padding:"7px 10px",borderBottom:"1px solid rgba(13,37,69,.3)",cursor:"pointer",background:i===0?"rgba(255,0,64,.02)":"transparent"}}
                  onClick={()=>{const ip=a.msg.match(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/)?.[0];if(ip){setQuery(ip);setMod("search");}}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:2}}>
                    <div style={{width:4,height:4,borderRadius:"50%",background:LVLS[a.lvl],flexShrink:0}} className={a.lvl==="CRÍTICO"?"ap":""}/>
                    <span style={{fontFamily:"var(--fm)",fontSize:7,color:LVLS[a.lvl]}}>{a.lvl}</span>
                    <span style={{fontFamily:"var(--fm)",fontSize:7,color:"#2a4060",marginLeft:"auto"}}>{TS(a.ts)}</span>
                  </div>
                  <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#c8d8f0",lineHeight:1.4,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{a.msg}</div>
                </div>
              ))}
            </div>
            <div style={{borderTop:"1px solid #0d2545"}}>
              <div className="hdr">◈ AGENTES</div>
              <div style={{padding:"6px 10px",maxHeight:185,overflow:"auto"}} className="sb">
                {AGENTS.map(a=>(
                  <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"4px 0",borderBottom:"1px solid rgba(13,37,69,.25)"}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#c8d8f0"}}>{a.name.replace(" Agent","").replace(" Monitor","")}</div>
                      <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#2a4060",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{agLogs[a.id]?.[0]?.msg?.slice(0,20)||"idle"}</div>
                    </div>
                    <span className={`tag${agStatus[a.id]==="running"?" ap":""}`} style={{background:agStatus[a.id]==="running"?`${a.color}14`:"transparent",color:agStatus[a.id]==="running"?a.color:"#2a4060",border:`1px solid ${agStatus[a.id]==="running"?a.color+"30":"#0d2545"}`,fontSize:7,flexShrink:0,marginLeft:4}}>
                      {agStatus[a.id]==="running"?"RUN":"IDLE"}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{padding:"8px 10px",borderTop:"1px solid #0d2545"}}>
                <div style={{fontFamily:"var(--fm)",fontSize:7,color:"#4a6080",marginBottom:4}}>LLM ATIVO</div>
                <div style={{fontFamily:"var(--fm)",fontSize:9,color:"#00d4ff"}}>{prov.toUpperCase()}</div>
                <div style={{fontFamily:"var(--fm)",fontSize:8,color:"#00ff9d",marginBottom:4}}>{model.split("/").pop()?.split(":")[0].slice(0,22)}</div>
                {keys[prov]
                  ?<span className="tag" style={{background:"rgba(0,255,157,.07)",color:"#00ff9d",border:"1px solid rgba(0,255,157,.2)",fontSize:7}}>● KEY CONFIGURADA</span>
                  :<span className="tag" style={{background:"rgba(245,158,11,.07)",color:"#f59e0b",border:"1px solid rgba(245,158,11,.2)",fontSize:7,cursor:"pointer"}} onClick={()=>setMod("config")}>⚠ CONFIGURAR KEY</span>
                }
              </div>
            </div>
          </div>
        </div>

        {/* STATUS BAR */}
        <div style={{height:24,background:"rgba(0,212,255,.025)",borderTop:"1px solid #0d2545",display:"flex",alignItems:"center",padding:"0 14px",gap:18,flexShrink:0}}>
          {[["VERSÃO","3.0-NEXUS"],["LLM",`${prov}/${model.split("/").pop()?.split(":")[0].slice(0,14)}`],["APIs",`${OSINT_APIS.length} integradas`],["MAPA","Leaflet + ESRI Satellite"],["AVIÕES","OpenSky Network API"]].map(([k,v],i)=>(
            <span key={i} style={{fontFamily:"var(--fm)",fontSize:8,color:"#2a4060",whiteSpace:"nowrap"}}>{k}: <span style={{color:"#00d4ff"}}>{v}</span></span>
          ))}
          <div style={{marginLeft:"auto",fontFamily:"var(--fm)",fontSize:8,color:"#00ff9d"}}>● NEXUS CIOC OPERATIONAL <span className="ab">_</span></div>
        </div>
      </div>
    </>
  );
}
