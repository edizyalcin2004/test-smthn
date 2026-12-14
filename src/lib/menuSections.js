// The API has source categories but no platform-specific sort ranks.
// Preserve order within each group while keeping meal menus first and drinks last.
export function menuSections(items) {
  const rank = (category) => {
    const c = category.toLocaleLowerCase('tr');
    if (/içecek|içecekler|icecek|meşrubat|mesrubat|kahve|çay|ayran|su ve/.test(c) && !/menü|menu/.test(c)) return 5;
    if (/sos/.test(c) && !/menü|menu/.test(c)) return 4;
    if (/tatlı|dondurma|dessert/.test(c)) return 3;
    if (/yan ürün|atıştır|patates|ekstra/.test(c) && !/menü|menu/.test(c)) return 2;
    if (/menü|menu|meal|teklif|fırsat|paylaş|kampanya|en sevilen/.test(c)) return 0;
    return 1;
  };
  const groups = new Map();
  for (const item of items) {
    const category = item.category || 'Diğer';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(item);
  }
  return [...groups].map(([cat, items]) => ({ cat, items })).sort((a, b) => rank(a.cat) - rank(b.cat));
}
