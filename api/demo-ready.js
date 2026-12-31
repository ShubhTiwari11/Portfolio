// Only the two public demo hosts can be checked. Never forward visitor credentials.
const apps = new Map([['staybook','https://staybook-a2jz.onrender.com'],['meetease','https://meetease-9mjh.onrender.com']]);
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  const origin = apps.get(req.query.app);
  if (!origin || req.method !== 'GET') return res.status(400).json({ready:false});
  const options = {headers:{Accept:'application/json, text/html;q=0.9'},redirect:'error', signal:AbortSignal.timeout(6500),cache:'no-store'};
  try {
    const health = await fetch(origin+(req.query.app==='staybook'?'/api/rooms?limit=1':'/api/health?check='+Date.now()),options);
    if (!health.ok || !health.headers.get('content-type')?.includes('application/json')) throw Error();
    const result = await health.json();
    // StayBook's deployed /api/health only reports process uptime. Exercise a real read.
    const connected = req.query.app==='staybook'
      ? Array.isArray(result.data) && result.success!==false
      : result.success && result.data?.database==='connected';
    if (!connected) throw Error();
    const home = await fetch(origin+'/?check='+Date.now(),options);
    const html = home.ok && await home.text();
    const title = html && html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const ready = !!title && title[1].toLowerCase().includes(req.query.app) && /<script\b/i.test(html);
    return res.status(200).json({ready});
  } catch {return res.status(200).json({ready:false});}
};