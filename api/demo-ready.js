// Only the two public demo hosts can be checked. Never forward visitor credentials.
const apps = new Map([['staybook','https://staybook-a2jz.onrender.com'],['meetease','https://meetease-9mjh.onrender.com']]);
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  const origin = apps.get(req.query.app);
  if (!origin || req.method !== 'GET') return res.status(400).json({ready:false});
  const options = {redirect:'error', signal:AbortSignal.timeout(6500),cache:'no-store'};
  try {
    const health = await fetch(origin+'/api/health',options);
    if (!health.ok || !health.headers.get('content-type')?.includes('application/json')) throw Error();
    const result = await health.json();
    if (!result.success || (req.query.app==='meetease' && result.data?.database!=='connected')) throw Error();
    const home = await fetch(origin+'/',options);
    const html = home.ok && await home.text();
    const ready = !!html && /<title[^>]*>[^<]*(StayBook|MeetEase)/i.test(html) && /<script\b/i.test(html);
    return res.status(200).json({ready});
  } catch {return res.status(200).json({ready:false});}
};