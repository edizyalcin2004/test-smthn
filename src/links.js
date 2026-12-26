// Where a tapped link goes. Pure, so it is tested without a phone.
export const HOME = 'https://pryce-backend-production.up.railway.app';
export const START = HOME + '/web/app/';

const parse = (url) => {
  const m = /^([a-z][a-z0-9+.-]*):(?:\/\/([^/?#]*))?([^?#]*)/i.exec(String(url || ''));
  return m && { scheme: m[1].toLowerCase(), host: (m[2] || '').toLowerCase(), path: m[3] || '/' };
};

// 'stay'  = Doybi's own screens, shown inside the app
// 'open'  = everything else on the web: the phone opens it, so Trendyol opens Trendyol's app
// 'block' = anything that is not a normal web, mail or phone link
export function where(url) {
  if (url === 'about:blank') return 'stay';
  const u = parse(url), home = parse(START);
  if (!u) return 'block';
  if (u.scheme === 'https') return u.host === home.host && u.path.startsWith(home.path) ? 'stay' : u.host && !u.host.includes('@') ? 'open' : 'block';
  return u.scheme === 'mailto' || u.scheme === 'tel' ? 'open' : 'block';
}

// Messages are believed only from Doybi's own pages, and only these three kinds.
export function message(url, data) {
  if (where(url) !== 'stay' || url === 'about:blank') return null;
  try {
    const m = JSON.parse(data);
    if (m.t === 'ready' || m.t === 'buzz') return { t: m.t };
    if (m.t === 'copy' && typeof m.text === 'string' && m.text.length <= 200) return { t: 'copy', text: m.text };
  } catch {}
  return null;
}

// Runs in the page before Doybi starts: which phone this is and how much the notch and home bar take.
export const hello = (phone) => `window.DOYBI_PHONE=${JSON.stringify(phone)};true;`;
export const edges = ({ top, bottom }) => `if(window.DOYBI_PHONE){Object.assign(window.DOYBI_PHONE,${JSON.stringify({ top, bottom })});dispatchEvent(new Event('doybi-edges'));}true;`;
