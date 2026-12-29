import json, sys
data = [json.loads(line) for line in open(sys.argv[1])]
locales = {'en-US','fa-IR','ar-EG','bn-BD','sv-SE','my-MM'}
assert len(data)==18
for version in ('base','roundOnly','fixed'):
    rows = [r for r in data if r['variant']==version]
    assert len(rows)==6 and {r['locale'] for r in rows}==locales
    print(version, 'locale total callback controlled prop numeric tie')
    for r in rows:
        assert len(r['rows'])==9 and all(s['total']==100 for s in r['rows'].values())
        counts = [sum(s[k] for s in r['rows'].values()) for k in ('total','callback','controlled','prop','numeric')]
        print(r['locale'],*counts,r['tie'])
        if version=='fixed':
            assert counts==[900]*5 and r['tie']=='1.01'
        elif version=='roundOnly':
            assert counts==[900,100,100,100,900] and r['tie']=='1.00'
        else:
            assert counts[1]==100 and counts[2]==(100 if r['locale'] in ('en-US','sv-SE') else 0)
        if r['locale']=='en-US': print('mixed',r['rows']['mixed']['example'])
