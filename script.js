
const LS="acc_full_v1";
function defaults(){
  return { lang:'ar', settings:{biz:'مؤسستي',currency:'SAR',vat:0},
    counters:{customers:1,suppliers:1,products:1,sales:1001,purchases:2001,payments:3001},
    users:[{username:'admin',password:'admin123',role:'admin'}],
    customers:[], suppliers:[], products:[],
    sales:[], purchases:[], payments:[]
  };
}
function load(){ try{return JSON.parse(localStorage.getItem(LS))||defaults();}catch(e){return defaults();} }
function save(s){ localStorage.setItem(LS, JSON.stringify(s)); }
function by(id){return document.getElementById(id)}
function q(sel){return document.querySelector(sel)}
function today(){return new Date().toISOString().slice(0,10)}
function esc(s){return (s??'').toString().replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]) )}
function money(n){ const s=load(); n=Number(n||0); return n.toLocaleString(s.lang==='ar'?'ar-EG':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' '+(s.settings.currency||'SAR'); }

/* i18n */
const T={
  ar:{ app:'حسابات', login:'تسجيل الدخول', username:'اسم المستخدم', password:'كلمة المرور', signIn:'دخول',
    dashboard:'لوحة التحكم', customers:'العملاء', suppliers:'الموردين', sales:'فواتير البيع', purchases:'فواتير الشراء',
    products:'المخزون', payments:'الدفعات', reports:'التقارير', statement:'كشف حساب', settings:'الإعدادات',
    ready:'جاهز — استخدم الأيقونات للدخول لكل صفحة', add:'إضافة', save:'حفظ', list:'القائمة', actions:'إجراء',
    name:'الاسم', phone:'الهاتف', email:'البريد', address:'العنوان', tax:'الرقم الضريبي', note:'ملاحظة', balance:'الرصيد',
    productName:'اسم الصنف', sku:'الكود', qty:'الكمية', cost:'التكلفة', price:'السعر',
    date:'التاريخ', customer:'العميل', supplier:'المورد', select:'اختر', addRow:'+ بند', discount:'خصم %', vat:'ضريبة %', paid:'مدفوع', total:'الإجمالي', subTotal:'الإجمالي قبل الضريبة',
    saveInvoice:'حفظ الفاتورة', view:'عرض', edit:'تعديل', del:'حذف', search:'بحث...', party:'الطرف', amount:'المبلغ',
    in:'واردة (من عميل)', out:'صادرة (إلى مورد)', addPayment:'حفظ الدفعة', paymentsLog:'سجل الدفعات',
    statementFor:'كشف حساب: ', invoices:'الفواتير', remain:'المتبقي', noInvoices:'لا توجد فواتير', noPayments:'لا توجد دفعات', print:'طباعة',
    lang:'EN', invalidCreds:'بيانات الدخول غير صحيحة', needParty:'الرجاء إضافة واختيار العميل/المورد أولاً', duplicate:'الاسم موجود مسبقًا',
  },
  en:{ app:'Accounts', login:'Sign in', username:'Username', password:'Password', signIn:'Login',
    dashboard:'Dashboard', customers:'Customers', suppliers:'Suppliers', sales:'Sales Invoices', purchases:'Purchase Invoices',
    products:'Inventory', payments:'Payments', reports:'Reports', statement:'Statement', settings:'Settings',
    ready:'Ready — use the icons to open each page', add:'Add', save:'Save', list:'List', actions:'Action',
    name:'Name', phone:'Phone', email:'Email', address:'Address', tax:'Tax No.', note:'Note', balance:'Balance',
    productName:'Product Name', sku:'SKU', qty:'Qty', cost:'Cost', price:'Price',
    date:'Date', customer:'Customer', supplier:'Supplier', select:'Select', addRow:'+ Row', discount:'Discount %', vat:'VAT %', paid:'Paid', total:'Total', subTotal:'Subtotal',
    saveInvoice:'Save Invoice', view:'View', edit:'Edit', del:'Delete', search:'Search...', party:'Party', amount:'Amount',
    in:'Incoming (from Customer)', out:'Outgoing (to Supplier)', addPayment:'Save Payment', paymentsLog:'Payments Log',
    statementFor:'Statement: ', invoices:'Invoices', remain:'Remain', noInvoices:'No invoices', noPayments:'No payments', print:'Print',
    lang:'عربي', invalidCreds:'Invalid credentials', needParty:'Please add & select a party first', duplicate:'Duplicate name',
  }
}
function tr(k){ const s=load(); return (T[s.lang||'ar'][k]||k) }
function setLang(l){ const s=load(); s.lang=l; save(s); location.reload(); }
function applyLang(){ const s=load(); const l=s.lang||'ar'; document.documentElement.dir = (l==='ar'?'rtl':'ltr'); document.body.classList.toggle('ltr', l==='en'); document.querySelectorAll('[data-i18n]').forEach(el=>{ el.textContent=tr(el.dataset.i18n) }); const btn=by('langbtn'); if(btn) btn.textContent=tr('lang'); }

/* Auth */
function login(e){ e.preventDefault(); const u=by('username').value.trim(), p=by('password').value; const s=load(); const ok=s.users.find(x=>x.username===u && x.password===p); if(ok){ sessionStorage.setItem('user',u); location.href='home.html'; } else alert(tr('invalidCreds')); }

/* Helpers */
function fillSelect(id,list,placeholder){ const el=by(id); if(!el) return; el.innerHTML = `<option value="">${placeholder||tr('select')}</option>` + (list||[]).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join(''); }
function calcBalance(type,id){ const s=load(); let bal=0; if(type==='customer'){ s.sales.filter(i=>i.partyId===id).forEach(i=> bal += (i.total - (i.paid||0))); s.payments.filter(p=>p.partyType==='customer'&&p.partyId===id&&p.type==='in').forEach(p=> bal -= Number(p.amount||0)); } else { s.purchases.filter(i=>i.partyId===id).forEach(i=> bal += (i.total - (i.paid||0))); s.payments.filter(p=>p.partyType==='supplier'&&p.partyId===id&&p.type==='out').forEach(p=> bal -= Number(p.amount||0)); } return bal; }
function searchFilter(value, rows){ value=(value||'').toLowerCase(); rows.forEach(r=>{ const hit=r.textContent.toLowerCase().includes(value); r.style.display = hit?'':'none'; }); }

/* Customers */
function addCustomer(e){ e.preventDefault(); const s=load(); const id=Number(by('c_id').value||0); const name=by('c_name').value.trim(); if(!name) return;
  if(!id && s.customers.some(c=>c.name.toLowerCase()===name.toLowerCase())){ alert(tr('duplicate')); return; }
  const obj={ id:id||s.counters.customers++, name, phone:by('c_phone').value, email:by('c_email').value, address:by('c_address').value, tax:by('c_tax').value, note:by('c_note').value };
  if(id){ const i=s.customers.findIndex(x=>x.id===id); if(i>-1) s.customers[i]=obj; } else s.customers.push(obj);
  save(s); renderCustomers(); e.target.reset(); by('c_id').value=''; }
function editCustomer(id){ const s=load(); const c=s.customers.find(x=>x.id===id); if(!c) return; ['id','name','phone','email','address','tax','note'].forEach(k=> by('c_'+k).value = c[k]||''); }
function delCustomer(id){ const s=load(); s.customers=s.customers.filter(x=>x.id!==id); save(s); renderCustomers(); }
function renderCustomers(){ const s=load(); const tb=by('customersBody'); if(!tb) return; tb.innerHTML = s.customers.map(c=>`<tr><td>${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.phone||'')}</td><td>${esc(c.email||'')}</td><td>${money(calcBalance('customer',c.id))}</td><td class="action"><button class="badge" onclick="editCustomer(${c.id})">${tr('edit')}</button><a class="badge" href="statement.html?type=customer&id=${c.id}">${tr('view')}</a><button class="badge" onclick="delCustomer(${c.id})">${tr('del')}</button></td></tr>`).join(''); const rows=[...tb.querySelectorAll('tr')]; const inp=by('c_search'); if(inp) inp.oninput=()=>searchFilter(inp.value, rows); }

/* Suppliers */
function addSupplier(e){ e.preventDefault(); const s=load(); const id=Number(by('s_id').value||0); const name=by('s_name').value.trim(); if(!name) return;
  if(!id && s.suppliers.some(c=>c.name.toLowerCase()===name.toLowerCase())){ alert(tr('duplicate')); return; }
  const obj={ id:id||s.counters.suppliers++, name, phone:by('s_phone').value, email:by('s_email').value };
  if(id){ const i=s.suppliers.findIndex(x=>x.id===id); if(i>-1) s.suppliers[i]=obj; } else s.suppliers.push(obj);
  save(s); renderSuppliers(); e.target.reset(); by('s_id').value=''; }
function editSupplier(id){ const s=load(); const c=s.suppliers.find(x=>x.id===id); if(!c) return; ['id','name','phone','email'].forEach(k=> by('s_'+k).value = c[k]||''); }
function delSupplier(id){ const s=load(); s.suppliers=s.suppliers.filter(x=>x.id!==id); save(s); renderSuppliers(); }
function renderSuppliers(){ const s=load(); const tb=by('suppliersBody'); if(!tb) return; tb.innerHTML = s.suppliers.map(c=>`<tr><td>${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.phone||'')}</td><td>${esc(c.email||'')}</td><td>${money(calcBalance('supplier',c.id))}</td><td class="action"><button class="badge" onclick="editSupplier(${c.id})">${tr('edit')}</button><a class="badge" href="statement.html?type=supplier&id=${c.id}">${tr('view')}</a><button class="badge" onclick="delSupplier(${c.id})">${tr('del')}</button></td></tr>`).join(''); const rows=[...tb.querySelectorAll('tr')]; const inp=by('s_search'); if(inp) inp.oninput=()=>searchFilter(inp.value, rows); }

/* Products */
function addProduct(e){ e.preventDefault(); const s=load(); const id=Number(by('p_id').value||0); const name=by('p_name').value.trim(); if(!name) return;
  const obj={ id:id||s.counters.products++, name, sku:by('p_sku').value, qty:Number(by('p_qty').value||0), cost:Number(by('p_cost').value||0), price:Number(by('p_price').value||0) };
  if(id){ const i=s.products.findIndex(x=>x.id===id); if(i>-1) s.products[i]=obj; } else s.products.push(obj);
  save(s); renderProducts(); e.target.reset(); by('p_id').value=''; }
function editProduct(id){ const s=load(); const p=s.products.find(x=>x.id===id); if(!p) return; ['id','name','sku','qty','cost','price'].forEach(k=> by('p_'+k).value = p[k]||''); }
function delProduct(id){ const s=load(); s.products=s.products.filter(x=>x.id!==id); save(s); renderProducts(); }
function renderProducts(){ const s=load(); const tb=by('productsBody'); if(!tb) return; tb.innerHTML = s.products.map(p=>`<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${esc(p.sku||'')}</td><td>${p.qty||0}</td><td>${money(p.cost)}</td><td>${money(p.price)}</td><td class="action"><button class="badge" onclick="editProduct(${p.id})">${tr('edit')}</button><button class="badge" onclick="delProduct(${p.id})">${tr('del')}</button></td></tr>`).join(''); const rows=[...tb.querySelectorAll('tr')]; const inp=by('p_search'); if(inp) inp.oninput=()=>searchFilter(inp.value, rows); }

/* Invoices */
function addItemRow(containerId){ const s=load(); const cont=by(containerId); const row=document.createElement('div'); row.className='row item-row';
  row.innerHTML = `<div class="col"><label>${tr('productName')}</label><select class="input prodSel">${['<option value="">'+tr('select')+'</option>'].concat(s.products.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>')).join('')}</select></div>
  <div class="col"><label>${tr('qty')}</label><input type="number" class="input qtySel" value="1"></div>
  <div class="col"><label>${tr('price')}</label><input type="number" class="input priceSel" value="0" step="0.01"></div>`;
  cont.appendChild(row);
}
function submitInvoice(kind){ const s=load(); const isSales=(kind==='sales'); const partySel=by(isSales?'sale_customer':'purchase_supplier');
  if(!partySel.value){ alert(tr('needParty')); location.href=isSales?'customers.html':'suppliers.html'; return; }
  const items=[...document.querySelectorAll('.item-row')].map(r=>({productId:Number(r.querySelector('.prodSel').value||0), qty:Number(r.querySelector('.qtySel').value||0), price:Number(r.querySelector('.priceSel').value||0)})).filter(x=>x.productId && x.qty>0);
  if(items.length===0){ alert('Add items'); return; }
  const inv={ id: isSales? s.counters.sales++ : s.counters.purchases++, date: by('date').value||today(), partyId:Number(partySel.value),
    items: items.map(x=>({...x, total:x.qty*x.price})), discount:Number(by('discount').value||0), vat:Number(by('vat').value||0), paid:Number(by('paid').value||0) };
  const sub=inv.items.reduce((a,b)=>a+b.total,0); const after=sub*(1-inv.discount/100); inv.vatAmount=after*(inv.vat/100); inv.total=after+inv.vatAmount;
  if(isSales){ s.sales.push(inv); inv.items.forEach(it=>{ const p=s.products.find(pp=>pp.id===it.productId); if(p) p.qty=(p.qty||0)-it.qty; }); }
  else { s.purchases.push(inv); inv.items.forEach(it=>{ const p=s.products.find(pp=>pp.id===it.productId); if(p) p.qty=(p.qty||0)+it.qty; }); }
  save(s); location.href=`invoice_view.html?type=${isSales?'sales':'purchases'}&id=${inv.id}`;
}

/* Payments */
function addPayment(e){ e.preventDefault(); const s=load(); const kind=by('pay_kind').value; const partyId=Number(by('pay_party').value||0); const amount=Number(by('pay_amount').value||0);
  if(!kind || !partyId || !amount) return;
  s.payments.push({ id:s.counters.payments++, type:(kind==='in'?'in':'out'), partyType:(kind==='in'?'customer':'supplier'), partyId, date:by('pay_date').value||today(), amount, note:by('pay_note').value||'' });
  save(s); renderPayments(); e.target.reset();
}
function renderPayments(){ const s=load(); const tb=by('paymentsBody'); if(!tb) return; tb.innerHTML = s.payments.map(p=>`<tr><td>${p.id}</td><td>${p.date}</td><td>${p.type==='in'?tr('in'):tr('out')}</td><td>${esc((p.partyType==='customer'? (s.customers.find(x=>x.id===p.partyId)||{}):(s.suppliers.find(x=>x.id===p.partyId)||{})).name||'')}</td><td>${money(p.amount)}</td><td>${esc(p.note||'')}</td></tr>`).join(''); }

/* Statement */
function renderStatementInit(){ const s=load(); const params=new URLSearchParams(location.search); const type=params.get('type')||by('as_type')?.value||''; const pid=Number(params.get('id')||0);
  if(by('as_type')){ by('as_type').value = type||''; }
  if(type==='customer') fillSelect('as_party', s.customers, tr('select')); else if(type==='supplier') fillSelect('as_party', s.suppliers, tr('select'));
  if(pid && by('as_party')){ by('as_party').value = pid; renderStatement(); }
}
function renderStatement(){ const s=load(); const type=by('as_type').value; const pid=Number(by('as_party').value||0); if(!type||!pid){ by('as_area').innerHTML='<div class="card small">'+tr('select')+'</div>'; return; }
  const party=(type==='customer'? s.customers.find(c=>c.id===pid): s.suppliers.find(c=>c.id===pid));
  let html=`<div class="card"><h3>${tr('statementFor')}${esc(party.name)}</h3><div class="small">${tr('balance')}: <b>${money(calcBalance(type,pid))}</b></div><hr>`;
  const invs=(type==='customer'? s.sales.filter(i=>i.partyId===pid): s.purchases.filter(i=>i.partyId===pid));
  html+=`<h4>${tr('invoices')}</h4><table class="table"><thead><tr><th>#</th><th>${tr('date')}</th><th>${tr('total')}</th><th>${tr('paid')}</th><th>${tr('remain')}</th></tr></thead><tbody>`;
  if(invs.length===0) html+=`<tr><td colspan="5">${tr('noInvoices')}</td></tr>`;
  else html+=invs.map(i=>`<tr><td>${i.id}</td><td>${i.date}</td><td>${money(i.total)}</td><td>${money(i.paid||0)}</td><td>${money(Math.max((i.total||0)-(i.paid||0),0))}</td></tr>`).join('');
  html+='</tbody></table>';
  const pays=s.payments.filter(p=>p.partyType===type && p.partyId===pid);
  html+=`<h4>${tr('payments')}</h4><table class="table"><thead><tr><th>#</th><th>${tr('date')}</th><th>${tr('amount')}</th><th>${tr('note')}</th></tr></thead><tbody>`;
  if(pays.length===0) html+=`<tr><td colspan="4">${tr('noPayments')}</td></tr>`;
  else html+=pays.map(p=>`<tr><td>${p.id}</td><td>${p.date}</td><td>${money(p.amount)}</td><td>${esc(p.note||'')}</td></tr>`).join('');
  html+='</tbody></table><div style="margin-top:8px"><button class="btn" onclick="window.print()">'+tr('print')+'</button></div></div>';
  by('as_area').innerHTML=html;
}

/* Invoice view */
function renderInvoiceView(){ const s=load(); const params=new URLSearchParams(location.search); const type=params.get('type')||'sales'; const id=Number(params.get('id')||0);
  const inv = (type==='sales'? s.sales.find(x=>x.id===id) : s.purchases.find(x=>x.id===id));
  const party = (type==='sales'? s.customers.find(c=>c.id===inv?.partyId): s.suppliers.find(c=>c.id===inv?.partyId));
  if(!inv){ by('invArea').innerHTML='<div class="card">Not found</div>'; return; }
  let html=`<div class="card print-area"><h2>${esc(s.settings.biz)} - ${(type==='sales')?tr('sales'):tr('purchases')} #${inv.id}</h2><div class="small">${tr('date')}: ${inv.date} | ${tr(type==='sales'?'customer':'supplier')}: ${esc(party?.name||'')}</div><hr><table class="table"><thead><tr><th>#</th><th>${tr('productName')}</th><th>${tr('qty')}</th><th>${tr('price')}</th><th>${tr('total')}</th></tr></thead><tbody>`;
  inv.items.forEach((it,i)=>{ const prod=s.products.find(p=>p.id===it.productId)||{}; html+=`<tr><td>${i+1}</td><td>${esc(prod.name||'')}</td><td>${it.qty}</td><td>${money(it.price)}</td><td>${money(it.total)}</td></tr>`; });
  html+=`</tbody></table><div style="margin-top:8px">${tr('total')}: <b>${money(inv.total)}</b></div><div style="margin-top:8px"><button class="btn" onclick="window.print()">${tr('print')}</button></div></div>`;
  by('invArea').innerHTML=html;
}

/* Page boot */
document.addEventListener('DOMContentLoaded',()=>{
  applyLang();
  const s=load(); const p=document.body.dataset.page||'';
  const btn=q('#langbtn'); if(btn){ btn.onclick=()=> setLang(s.lang==='ar'?'en':'ar'); }
  if(p==='customers'){ renderCustomers(); }
  if(p==='suppliers'){ renderSuppliers(); }
  if(p==='products'){ renderProducts(); }
  if(p==='sales'){ fillSelect('sale_customer', s.customers, tr('select')); }
  if(p==='purchases'){ fillSelect('purchase_supplier', s.suppliers, tr('select')); }
  if(p==='payments'){ fillSelect('pay_party', s.customers.concat(s.suppliers).map(x=>({id:x.id,name:x.name})), tr('select')); renderPayments(); }
  if(p==='statement'){ renderStatementInit(); }
  if(p==='invoice_view'){ renderInvoiceView(); }
});
