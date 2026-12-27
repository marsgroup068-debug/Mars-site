const {chromium}=require('playwright');const fs=require('fs');const T=__dirname+'/../theme/assets/';
const prod=(t,cols,n)=>({t,u:'/products/'+t,f:'LE 0',c:cols.map(k=>({v:k,k,h:'#777',l:k,i:['https://x.test/'+t+'-'+k+'.jpg?v=1'],z:'https://x.test/cut-'+t+'-'+k+'.png'})),m:[],v:cols.flatMap((k,i)=>['36','38','40'].map((s,j)=>[n+i*10+j,k,s,(i==1&&j==2)?0:1,100000+n,j==0?120000+n:0]))});
const A=prod('laila',['Black','Camel'],100),B=prod('dana',['Black','Camel','Navy'],500),C=prod('hana',['Navy'],900);
const J=d=>`<script type="application/json" data-ev-json>${JSON.stringify(d)}</script>`;
const buy=`<form data-buy><fieldset data-colors hidden><span data-color-name></span><div class="ev-sw" data-sw></div></fieldset><fieldset data-size-set hidden><div class="ev-pick" data-sizes></div></fieldset><button type=submit>add</button><button type=button data-now>now</button><p data-msg data-pick="PICK" data-fail="FAIL" data-out="OUT"></p></form>`;
const card=d=>`<li><article data-ev-card><div class="ev-shot"><a href="/x"><img data-main></a><div data-quick data-label="Add"></div></div><div data-sw></div><p data-msg data-fail="FAIL"></p>${J(d)}</article></li>`;
const html=`<!doctype html><html lang=en><script type="importmap">{"imports":{"@shopify/events":"/ev.js"}}</script><script>const Theme={routes:{cart_add_url:'/en/cart/add.js',cart_url:'/en/cart'}}</script><body>
<cart-items-component data-section-id="cart-drawer"></cart-items-component>
<div id=p data-ev-product><div data-gal></div><p data-price></p>${buy}${J(A)}</div>
<section id=c data-ev-collection><div data-filters><div data-f-colors></div><div data-f-sizes></div><button data-clear hidden>x</button></div><b data-count></b><select data-sort><option value=a>a<option value=b>b</select><ul>${card(A)}${card(B)}${card(C)}</ul><p data-none hidden></p></section>
<section id="evay-builder"><form class="ev-build"><div class="ev-stage"><img data-img=b><img data-img=a></div><div data-list=a></div><div data-list=b></div><span data-color-name></span><div data-sw></div><i data-size-name=a>SA</i><div data-list=sizeA></div><i data-size-name=b>SB</i><div data-list=sizeB></div><b data-total></b><button class="ev-btn">set</button><p data-msg data-pick="PICK" data-fail="FAIL" data-none="NONE"></p></form>${J({a:[A,C],b:[B]})}</section>
<script type=module src="/evay-shop.js"></script></body></html>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage();const err=[],posts=[];let bad=false;p.on('pageerror',e=>err.push(e.message));
await p.route('**/*',r=>{const u=new URL(r.request().url());const f=(b,t)=>r.fulfill({body:b,contentType:t});
if(u.pathname=='/')return f(html,'text/html');if(u.pathname=='/evay-shop.js')return f(fs.readFileSync(T+'evay-shop.js','utf8'),'text/javascript');
if(u.pathname=='/ev.js')return f(`export class CartLinesUpdateEvent extends Event{constructor(d){super('up',{bubbles:true});Object.assign(this,d)}static createPromise(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}}static createCartFromAjaxResponse(c){return c}}`,'text/javascript');
if(u.pathname=='/en/cart/add.js'){posts.push(r.request().postDataJSON());return bad?r.fulfill({status:422,body:'{"description":"no"}',contentType:'application/json'}):f('{"items":[],"sections":{"cart-drawer":"<i></i>"}}','application/json')}
if(u.pathname=='/en/cart.js')return f('{"items":[1]}','application/json');if(u.hostname=='x.test')return r.fulfill({body:Buffer.from('R0lGODlhAQABAAAAACw=','base64'),contentType:'image/gif'});return f('<p>page','text/html')});
const ok=(n,v)=>console.log(v?'PASS':'FAIL',n);
await p.goto('http://shop.test/');await p.evaluate(()=>{window.got=[];document.addEventListener('up',async e=>{got.push([e.action,(await e.promise).detail.didError])})});
const t=s=>p.textContent(s);
ok('product price',(await t('#p [data-price]')).includes('LE 1,001 LE 1,201'));
await p.click('#p [type=submit]');ok('size required',await t('#p [data-msg]')=='PICK');
await p.click('#p [data-sizes] span:text-is("40")');await p.click('#p [aria-label=Camel]');
ok('sold-out size cleared',await p.isDisabled('#p input[value="40"]')&&!await p.locator('#p input[name=size]:checked').count());
ok('gallery follows colour',(await p.getAttribute('#p [data-gal] img','src')).includes('laila-Camel'));
await p.click('#p [data-sizes] span:text-is("38")');await p.click('#p [type=submit]');await p.waitForTimeout(200);
ok('add product',posts[0]?.items[0].id==111&&posts[0].sections=='cart-drawer');ok('cart event',(await p.evaluate(()=>got))[0]?.join()=='add,false');
await p.click('#c [data-f-colors] [aria-label=Navy]');ok('filter colour',await t('#c [data-count]')=='2'&&(await p.getAttribute('#c li:nth-child(2) img','src')).includes('dana-Navy'));
await p.click('#c [data-clear]');ok('clear',await t('#c [data-count]')=='3');
await p.click('#c li:nth-child(1) [data-quick] button:text-is("38")');await p.waitForTimeout(150);ok('quick add',posts[1]?.items[0].id==101);
await p.click('#evay-builder .ev-btn');ok('builder asks for both sizes',await t('#evay-builder [data-msg]')=='SA + SB: PICK');
await p.click('#evay-builder [data-list=sizeA] span:text-is("36")');await p.click('#evay-builder .ev-btn');ok('builder asks for the missing size',await t('#evay-builder [data-msg]')=='SB: PICK');
await p.click('#evay-builder [data-list=sizeB] span:text-is("40")');ok('builder total',await t('#evay-builder [data-total]')=='LE 2,006');
await p.click('#evay-builder .ev-btn');await p.waitForTimeout(150);ok('builder adds two different sizes',posts[2]?.items.map(x=>x.id).join()=='100,502');
await p.click('#evay-builder [data-sw] [aria-label=Camel]');ok('sold-out size drops for its piece only',await p.isChecked('#evay-builder input[name=sizeA][value="36"]')&&!await p.locator('#evay-builder input[name=sizeB]:checked').count());
await p.click('#evay-builder [data-sw] [aria-label=Black]');await p.click('#evay-builder [data-list=sizeB] span:text-is("40")');
bad=true;await p.click('#evay-builder .ev-btn');await p.waitForTimeout(150);ok('refusal shown',await t('#evay-builder [data-msg]')=='FAIL');
await p.click('#p [data-now]');await p.waitForURL('**/cart/111:1');ok('buy now',true);
await p.goto('http://shop.test/?variant=110');ok('variant link',await t('#p [data-color-name]')=='Camel');
await p.selectOption('#c [data-sort]','b');await p.waitForURL('**sort_by=b**');ok('sort',true);
console.log('errors',err);await b.close()})()
