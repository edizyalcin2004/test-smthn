// Render only source URLs supplied by the API. Never guess a host for relative paths.
export function sourceImageUrl(value, disabledHosts = []) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    if (url.hostname === 'cdn.getiryemek.com' || disabledHosts.includes(url.hostname)) return null;
    return url.href;
  } catch { return null; }
}

export function restaurantImage(restaurant) {
  if (sourceImageUrl(restaurant?.logo_url)) return restaurant.logo_url;
  return restaurant?.menu_items?.find((item) => sourceImageUrl(item.image_url))?.image_url || null;
}
