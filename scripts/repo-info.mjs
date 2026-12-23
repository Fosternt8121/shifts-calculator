const res = await fetch('https://api.github.com/repos/Fosternt8121/shifts-calculator', {
  headers: { 'User-Agent': 'shifts-calculator-setup' },
});
const data = await res.json();
console.log(
  JSON.stringify(
    {
      status: res.status,
      full_name: data.full_name,
      default_branch: data.default_branch,
      size: data.size,
      private: data.private,
      has_pages: data.has_pages,
      message: data.message,
    },
    null,
    2,
  ),
);
if (res.ok) {
  const commits = await fetch(
    'https://api.github.com/repos/Fosternt8121/shifts-calculator/commits?per_page=3',
    { headers: { 'User-Agent': 'shifts-calculator-setup' } },
  );
  const list = await commits.json();
  console.log('commits:', Array.isArray(list) ? list.length : list);
  if (Array.isArray(list)) {
    for (const c of list) console.log(c.sha.slice(0, 7), c.commit.message.split('\n')[0]);
  }
  const contents = await fetch(
    'https://api.github.com/repos/Fosternt8121/shifts-calculator/contents/',
    { headers: { 'User-Agent': 'shifts-calculator-setup' } },
  );
  const items = await contents.json();
  console.log('root:', Array.isArray(items) ? items.map((i) => i.name).join(', ') : JSON.stringify(items));
}
