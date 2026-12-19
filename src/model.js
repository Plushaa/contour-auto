/* AutoForm. Расчётная модель, редакция 1.0; все расценки учебные. */
const Model=(()=>{
const keys=['engine','gear','body','suspension','electric','cabin'];
const names=['Двигатель','Коробка передач','Кузов','Подвеска','Электрооборудование','Салон'];
const weights=[.30,.25,.20,.10,.10,.05];
const states=['Хорошее состояние','Небольшие замечания','Нужна диагностика','Требуется ремонт'];
const rates=[[0,3500,6500,95000],[0,4500,10000,120000],[0,25000,4500,85000],[0,3500,5000,35000],[0,2500,3500,26000],[0,10000,2500,24000]];
const severity=[12,25,40];const legal={restriction:'Ограничение регистрации',pledge:'Залог',vinMismatch:'Несоответствие VIN документам',crash:'Серьёзное ДТП',odometer:'Подозрение на скрученный пробег'};
const titles=['Рекомендуется к покупке','Рекомендуется после диагностики','Рекомендуется торг или дополнительная проверка','Не рекомендуется к покупке'];
const round=x=>Math.round(x),clamp=x=>Math.min(100,Math.max(0,x)),clean=x=>String(x??'').trim();
const number=x=>clean(x)===''?NaN:Number(x);const whole=x=>Number.isSafeInteger(number(x));
const id=()=>(typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():'v'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const catalogue=()=>[
 {id:'hj',brand:'Haval',model:'Jolion',generation:'I',faults:[{id:'hj1',unit:'gear',name:'Рывки при переключении роботизированной КПП',cost:10000,sev:1},{id:'hj2',unit:'electric',name:'Нестабильная работа электрооборудования',cost:6000,sev:0}]},
 {id:'ct',brand:'Chery',model:'Tiggo 4',generation:'I',faults:[{id:'ct1',unit:'suspension',name:'Посторонний шум в подвеске',cost:14000,sev:0},{id:'ct2',unit:'gear',name:'Вибрация трансмиссии при разгоне',cost:18000,sev:1}]},
 {id:'gc',brand:'Geely',model:'Coolray',generation:'I',faults:[{id:'gc1',unit:'gear',name:'Задержка при включении передачи',cost:16000,sev:1},{id:'gc2',unit:'body',name:'Следы коррозии на кромках кузова',cost:22000,sev:1}]}];
const empty=()=>({id:id(),brand:'',model:'',year:'',km:'',price:'',owners:'',vin:'',drive:'',trim:'',gearbox:'',fuel:'',market:'',liquidity:'',note:'',asof:new Date().getFullYear(),tech:Object.fromEntries(keys.map(k=>[k,''])),comments:Object.fromEntries(keys.map(k=>[k,''])),legal:Object.fromEntries(Object.keys(legal).map(k=>[k,'?'])),faults:[],example:false});
const demo=()=>Object.assign(empty(),{brand:'Haval',model:'Jolion',year:'2022',km:'64000',price:'1850000',owners:'2',gearbox:'Роботизированная',fuel:'Бензиновый',asof:2026,tech:{engine:'0',gear:'2',body:'1',suspension:'0',electric:'0',cabin:'1'},legal:{restriction:'no',pledge:'no',vinMismatch:'no',crash:'no',odometer:'?'},comments:{engine:'',gear:'Проверить работу роботизированной коробки перед покупкой.',body:'Косметические замечания.',suspension:'',electric:'',cabin:'Замечания по отделке.'},example:true});
const match=(c,cat)=>cat.find(x=>clean(x.brand).toLowerCase()===clean(c.brand).toLowerCase()&&clean(x.model).toLowerCase()===clean(c.model).toLowerCase());
function validate(c){
 const e={};if(!clean(c.brand))e.brand='Укажите марку.';if(!clean(c.model))e.model='Укажите модель.';
 if(!whole(c.year)||+c.year<1886||+c.year>new Date().getFullYear())e.year='Введите год от 1886 до '+new Date().getFullYear()+'.';
 if(!whole(c.km)||+c.km<0)e.km='Введите пробег целым числом, от нуля.';if(!whole(c.price)||+c.price<=0)e.price='Цена должна быть положительным целым числом.';
 if(clean(c.owners)&&(!whole(c.owners)||+c.owners<1))e.owners='Укажите целое число владельцев от одного.';
 if(clean(c.market)&&(!whole(c.market)||+c.market<=0))e.market='Цена аналога должна быть больше нуля.';
 if(clean(c.vin)&&!/^[A-HJ-NPR-Z0-9]{17}$/i.test(clean(c.vin)))e.vin='VIN: 17 латинских букв и цифр без I, O и Q. Либо оставьте поле пустым.';
 keys.forEach((k,i)=>{if(!['0','1','2','3'].includes(c.tech[k]))e['tech.'+k]='Выберите состояние: '+names[i].toLowerCase()+'.';});return e;
}
const classify=r=>r<=30?0:r<=55?1:r<=75?2:3;
function calc(c,cat){
 const errors=validate(c);if(Object.keys(errors).length)return{errors};
 const asof=Math.max(+c.year,Number(c.asof)||new Date().getFullYear()),age=asof-+c.year,km=+c.km,price=+c.price;
 const model=match(c,cat),items=(model?.faults||[]).filter(f=>c.faults.includes(f.id));
 const group={T:0,L:0,E:0,M:0},con=[],expenses=[],issues=[],missing=[],critical=[];
 const add=(g,n,s)=>{if(n){group[g]+=n;con.push({g,n,s})}};
 const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
 keys.forEach((k,i)=>{let st=+c.tech[k],cost=rates[i][st];add('T',st/3*100*weights[i],names[i]+': '+states[st].toLowerCase());
 const same=items.filter(f=>f.unit===k);let marked=same.reduce((a,f)=>a+f.cost,0);let sum=Math.max(cost,marked);
 if(sum)expenses.push({s:names[i],note:same.length?'Симптомы: '+same.map(f=>f.name).join('; ')+'; учтена большая из оценки узла и суммы отмеченных работ.':states[st],cost:sum});
 if(st>=2)issues.push((st===2?'Пройти диагностику: ':'Уточнить объём ремонта: ')+names[i].toLowerCase()+'.');});
 for(let k of Object.keys(legal)){if(c.legal[k]==='?')missing.push(legal[k]);if(k==='crash'&&c.legal[k]==='minor')add('L',10,'Отмечено небольшое ДТП');if(c.legal[k]==='yes'){
 if(['restriction','pledge','vinMismatch'].includes(k)){critical.push(legal[k]);add('L',100,legal[k]);}
 else add('L',k==='crash'?45:30,legal[k]);}}
 if(clean(c.owners)){if(+c.owners>=4)add('L',Math.min(30,(+c.owners-3)*10),'Количество владельцев: '+c.owners);}else missing.push('Количество владельцев');
 const repair=expenses.reduce((a,e)=>a+e.cost,0);
 if(clean(c.market)){let delta=(price/+c.market-1)*100;if(delta>0)add('E',Math.min(40,delta*2),'Цена выше указанного ориентира на '+round(delta)+'%');}
 else missing.push('Цена сопоставимого автомобиля');
 if(age>=8)add('E',Math.min(25,(age-7)*3),'Возраст: '+age+' лет на год оценки');
 if(km>Math.max(15000,age*15000))add('E',Math.min(25,(km/Math.max(15000,age*15000)-1)*30),'Пробег выше учебного ориентира 15 000 км в год');
 if(repair)add('E',Math.min(50,repair/price*250),'Расходы по введённым признакам: '+money(repair));
 if(c.liquidity==='low')add('E',20,'Отмечена низкая ликвидность модели');if(!c.liquidity)missing.push('Ликвидность');
 if(!model)missing.push('Модель отсутствует в справочнике');
 items.forEach(f=>add('M',severity[f.sev],f.name));
 const scores=Object.fromEntries(Object.entries(group).map(([k,v])=>[k,clamp(round(v))]));const r=round(.4*scores.T+.3*scores.L+.2*scores.E+.1*scores.M);
 const band=classify(r);const mustInspect=keys.some(k=>+c.tech[k]>=2)||c.legal.crash==='yes'||c.legal.odometer==='yes'; const final=critical.length?3:(band===0&&mustInspect?1:band);
 if(c.legal.odometer==='yes')issues.push('Сопоставить заявленный пробег с историей обслуживания.');if(c.legal.crash==='yes')issues.push('Проверить восстановление кузова после ДТП.');if(critical.length)issues.unshift('Не переходить к сделке: '+critical.join('; ').toLowerCase()+'.');
 const legalMissing=Object.keys(c.legal).some(k=>c.legal[k]==='?')||!clean(c.owners);
 return {scores,r,band,final,title:titles[final],critical,con,expenses,repair,missing,issues,preliminary:missing.length>0,legalMissing,mustInspect,modelKnown:!!model};
}
return{keys,names,weights,states,rates,severity,legal,titles,clean,empty,demo,match,validate,calc,classify,catalogue,id};
})();if(typeof module!=='undefined'&&module.exports)module.exports=Model;