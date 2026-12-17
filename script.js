const $=id=>document.getElementById(id);
let transactions=JSON.parse(localStorage.getItem('ledgerly_transactions')||'[]');
let budget=Number(localStorage.getItem('ledgerly_budget')||0);
let categoryChart,monthlyChart;
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
$('budgetInput').value=budget||'';
$('date').value=new Date().toISOString().slice(0,10);
function save(){localStorage.setItem('ledgerly_transactions',JSON.stringify(transactions));localStorage.setItem('ledgerly_budget',String(budget));render()}
function totals(){let income=transactions.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);let expenses=transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);return{income,expenses,balance:income-expenses}}
function render(){
 const t=totals();$('balance').textContent=money(t.balance);$('income').textContent=money(t.income);$('expenses').textContent=money(t.expenses);
 const spent=transactions.filter(x=>x.type==='expense'&&x.date.slice(0,7)===new Date().toISOString().slice(0,7)).reduce((s,x)=>s+x.amount,0);
 $('budgetText').textContent=budget?`${money(spent)} spent of ${money(budget)} this month.`:'Set a monthly budget to monitor expenses.';
 $('budgetBar').style.width=budget?Math.min(100,spent/budget*100)+'%':'0%';$('budgetStatus').textContent=budget?(spent>budget?'Budget exceeded. Review your spending.':`${Math.round(spent/budget*100)}% of budget used`):'No budget set';
 const query=$('search').value.toLowerCase(),filter=$('typeFilter').value;
 const shown=transactions.filter(x=>(filter==='all'||x.type===filter)&&(x.description+' '+x.category).toLowerCase().includes(query)).sort((a,b)=>b.date.localeCompare(a.date));
 $('transactionRows').innerHTML=shown.map(x=>`<tr><td><b>${escapeHTML(x.description)}</b></td><td>${escapeHTML(x.category)}</td><td>${x.date.split('-').reverse().join('/')}</td><td><span class="pill ${x.type}">${x.type}</span></td><td class="${x.type==='income'?'amount-income':'amount-expense'}">${x.type==='income'?'+':'−'} ${money(x.amount)}</td><td><button class="delete" data-id="${x.id}" aria-label="Delete transaction">×</button></td></tr>`).join('');
 $('emptyState').style.display=shown.length?'none':'block';
 document.querySelectorAll('.delete').forEach(b=>b.addEventListener('click',()=>{transactions=transactions.filter(x=>x.id!==b.dataset.id);save()}));
 drawCharts();
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function drawCharts(){
 const expenses=transactions.filter(t=>t.type==='expense'),cats={};expenses.forEach(t=>cats[t.category]=(cats[t.category]||0)+t.amount);
 if(categoryChart)categoryChart.destroy();categoryChart=new Chart($('categoryChart'),{type:'doughnut',data:{labels:Object.keys(cats),datasets:[{data:Object.values(cats),backgroundColor:['#c7a65a','#8ac69b','#6c9a83','#b98d6b','#829bba','#d38e83','#9a8cba'],borderWidth:0}]},options:{maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:'#b8c5b9',usePointStyle:true,padding:16}}}}});
 const months=Array.from({length:6},(_,i)=>{let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return d.toISOString().slice(0,7)});
 const sums=type=>months.map(m=>transactions.filter(t=>t.type===type&&t.date.slice(0,7)===m).reduce((s,t)=>s+t.amount,0));
 if(monthlyChart)monthlyChart.destroy();monthlyChart=new Chart($('monthlyChart'),{type:'bar',data:{labels:months.map(m=>new Date(m+'-01').toLocaleString('en',{month:'short'})),datasets:[{label:'Income',data:sums('income'),backgroundColor:'#8ac69b',borderRadius:5},{label:'Expenses',data:sums('expense'),backgroundColor:'#c7a65a',borderRadius:5}]},options:{maintainAspectRatio:false,plugins:{legend:{labels:{color:'#b8c5b9'}}},scales:{x:{ticks:{color:'#9aa99d'},grid:{display:false}},y:{ticks:{color:'#9aa99d'},grid:{color:'#2b3a30'}}}}});
}
$('addBtn').onclick=()=>$('modal').classList.remove('hidden');$('closeModal').onclick=()=>$('modal').classList.add('hidden');
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').classList.add('hidden')});
$('transactionForm').onsubmit=e=>{e.preventDefault();const amount=Number($('amount').value);if(!Number.isFinite(amount)||amount<=0)return alert('Enter a valid amount.');transactions.push({id:crypto.randomUUID(),description:$('description').value.trim(),type:$('type').value,amount,category:$('category').value,date:$('date').value});e.target.reset();$('date').value=new Date().toISOString().slice(0,10);$('modal').classList.add('hidden');save()};
$('saveBudget').onclick=()=>{const n=Number($('budgetInput').value);if(n<0||!Number.isFinite(n))return alert('Enter a valid budget.');budget=n;save()};
$('search').oninput=render;$('typeFilter').onchange=render;
$('exportBtn').onclick=()=>{const rows=[['Description','Type','Category','Date','Amount'],...transactions.map(t=>[t.description,t.type,t.category,t.date,t.amount])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='ledgerly-transactions.csv';a.click();URL.revokeObjectURL(a.href)};
render();