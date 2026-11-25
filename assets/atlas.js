const select = selector => document.querySelector(selector);
function dateKey(date){return String(date).split(/[-.]/).map(part=>part.padStart(2,'0')).join('-');}
async function openIndex(){
  const config=await LuvsicBlog.loadConfig();
  LuvsicBlog.applyTheme(LuvsicBlog.resolveInitialTheme(config.defaults?.theme || 'auto'));
  LuvsicBlog.renderTopbar('#site-topbar',config);LuvsicBlog.renderFooter('#site-footer',config);
  const {posts}=await LuvsicBlog.loadPostsIndex();
  const names=new Map(config.categories.map(category=>[category.id,category.name]));
  posts.sort((first,second)=>dateKey(second.date).localeCompare(dateKey(first.date)));
  const getName=post=>names.get(post.category)||post.category;
  const filter=select('#category');
  const categories = new Set(posts.map(post => post.category));
  for(const id of categories) filter.add(new Option(names.get(id) || id,id));
  const url = new URL(location.href);
  const active = url.searchParams.get('category');
  if(categories.has(active)) filter.value = active;
  function fill(){
    const rows=posts.flatMap((post,index)=>{
      if(filter.value && post.category!==filter.value)return [];
      const row=document.createElement('a');row.className='ledger-row';row.href='post.html?slug='+encodeURIComponent(post.slug);
      for(const value of [String(index+1).padStart(2,'0'),post.title,getName(post),dateKey(post.date).replaceAll('-','.')]){
        const cell=document.createElement('span');cell.textContent=value;row.append(cell);
      }
      return [row];
    });
    select('#entries').replaceChildren(...rows);
  }
  fill();filter.addEventListener('change',()=>{
    if(filter.value) url.searchParams.set('category',filter.value);
    else url.searchParams.delete('category');
    url.hash=location.hash;history.replaceState(null,'',url);fill();
  });
}
openIndex().catch(()=>{select('#entries').textContent='目录未能载入，请刷新页面。';});
