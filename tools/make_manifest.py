# Writes agent-manifest.json and links.json for one site from the skill's template.
# Usage: python make_manifest.py <site_dir> <network> <front_agent> <json-config>
import json, sys, os
site, network, front, cfg = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
here = os.path.dirname(os.path.abspath(__file__))
lines = open(os.path.join(site, network + '.hocon'), encoding='utf-8').read().splitlines()
start = next(i for i, l in enumerate(lines) if '"sample_queries": [' in l)
queries = []
for l in lines[start + 1:]:
    s = l.strip()
    if s.startswith(']'):
        break
    queries.append(json.loads(s.rstrip(',')))
raw = open(os.path.join(here, 'agentify-website', 'templates', 'agent-manifest.json'), encoding='utf-8').read()
for a, b in [('<network_name>', network), ('<front_agent_name>', front), ('<protocol_name>', 'nsdeploy'), ('<Site name>', cfg['brand'])]:
    raw = raw.replace(a, b)
m = json.loads(raw)
n = m['networks'][0]
n['description'] = cfg['description']
n['tags'] = cfg['tags']
n['sample_queries'] = queries
m['allowed_peers'] = cfg['peers']
m['peer_policy']['note'] = cfg['peer_note']
m['theme']['primary'] = cfg['primary']
m['actions']['agentTools'] = cfg['tools']
json.dump(m, open(os.path.join(site, 'agent-manifest.json'), 'w', encoding='utf-8', newline='\n'), indent=2, ensure_ascii=False)
json.dump({"version": 1, "networks": {network: {}}}, open(os.path.join(site, 'links.json'), 'w', newline='\n'), indent=2)
print(len(queries), 'sample queries')
