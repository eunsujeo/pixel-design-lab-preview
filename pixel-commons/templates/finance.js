import { chart } from '../lib/charts.js';
import { icon } from '../lib/icons.js';
import { templateShell, element } from './shell.js';

const $=s=>document.querySelector(s), nf=new Intl.NumberFormat('ko-KR');
const shell=templateShell({id:'finance',name:'모아 장부',symbol:'wallet',links:[['보유 자산','#holdings'],['최근 거래','#activity']]});
const holdings=[
  {name:'생활 예금',kind:'현금',code:'CASH · 01',units:1,unit:7960000,desc:'결제와 이체에 사용하는 예금 잔액입니다.'},
  {name:'시장 바구니',kind:'주식',code:'IDX · 12',units:80,unit:120000,desc:'여러 산업을 함께 담은 가상의 주식 묶음입니다.'},
  {name:'3년 만기 채권',kind:'채권',code:'BND · 03',units:45,unit:100000,desc:'만기가 3년인 가상 채권의 현재 평가액입니다.'},
  {name:'배당 바구니',kind:'주식',code:'DIV · 08',units:40,unit:70000,desc:'정기 분배금을 받는 가상의 주식 묶음입니다.'},
];
const value=h=>h.units*h.unit;
const total=holdings.reduce((n,h)=>n+value(h),0);
const share=n=>(n*100/total).toFixed(1)+'%';
const periods={
  1:[['10.31','11.07','11.14','11.21','11.30'],[24000000,24150000,24100000,24530000,total]],
  3:[['08.31','09.15','09.30','10.15','10.31','11.15','11.30'],[22900000,23030000,23450000,23300000,24000000,24260000,total]],
  6:[['05.31','06.30','07.31','08.31','09.30','10.31','11.30'],[20800000,21640000,21100000,22900000,23450000,24000000,total]],
};
const symbols={현금:'wallet',주식:'pulse',채권:'paper'};
const types=Object.keys(symbols);
const tx=[['11.29','생활 예금','입금',420000],['11.26','시장 바구니','매수',-240000],['11.22','배당 바구니','분배금',64000]];
$('#total').textContent=nf.format(total);
const trend=chart($('#trend'),{type:'area',labels:[],values:[],title:'첫날 대비 평가액 변화',unit:'원'});
chart($('#allocation'),{type:'donut',labels:types,values:types.map(t=>holdings.filter(h=>h.kind===t).reduce((n,h)=>n+value(h),0)),unit:'원',title:'종류별 평가액'});
function period(){
  const [labels,values]=periods[$('#period').value];
  const diff=total-values[0];
  $('#change').textContent=labels[0]+' 대비 +'+nf.format(diff)+'원 (+'+(100*diff/values[0]).toFixed(2)+'%)';
  $('#period-limits').textContent=labels[0]+' 시작 '+nf.format(values[0])+'원 · '+labels.at(-1)+' 마감 '+nf.format(total)+'원';
  const rows=$('#balance-rows');rows.replaceChildren();
  values.forEach((amount,i)=>{
    const row=document.createElement('tr'),day=element('th',labels[i]);day.scope='row';
    row.append(day,element('td',nf.format(amount)+'원','amount'));rows.append(row);
  });
  trend.update({labels,values:values.map(amount=>amount-values[0])});
}
function detail(asset){
  $('#asset-title').textContent=asset.name;$('#asset-kind').textContent=asset.kind+' · '+asset.code;$('#asset-desc').textContent=asset.desc;
  const dl=$('#asset-data');dl.replaceChildren();
  const facts=[['현재 평가액',nf.format(value(asset))+'원'],['전체 비중',share(value(asset))],['평가일','11월 30일']];
  if(asset.kind!=='현금')facts.splice(1,0,['보유 수량',nf.format(asset.units)+'단위'],['단위 평가액',nf.format(asset.unit)+'원']);
  facts.forEach(([label,val])=>dl.append(element('dt',label),element('dd',val)));
}
function displayHoldings(){
  const type=$('#asset-filter').value,tbody=$('#positions');tbody.replaceChildren();
  for(const h of holdings.filter(h=>type==='all'||h.kind===type)){
    const tr=document.createElement('tr'),name=document.createElement('th');name.scope='row';
    const open=element('button',undefined,'inline-action asset-name');open.type='button';open.dataset.pcOpen='asset-detail';open.setAttribute('aria-label',h.name+' 상세 보기');
    const mark=element('span',undefined,'emblem');mark.append(icon(symbols[h.kind]));
    const text=document.createElement('span');text.append(element('strong',h.name),element('small',h.code));
    open.append(mark,text);open.addEventListener('click',()=>detail(h));name.append(open);tr.append(name,element('td',nf.format(value(h))+'원','amount'),element('td',share(value(h)),'amount'));
    tbody.append(tr);
  }
}
for(const [index,[date,asset,action,amount]] of tx.entries()){
  const tr=document.createElement('tr'),td=document.createElement('td');
  const open=element('button',undefined,'inline-action asset-name');open.type='button';open.dataset.pcOpen='asset-detail';
  const block=document.createElement('span');block.append(element('strong',asset),element('small',action));open.append(block);
  open.setAttribute('aria-label',date+' '+asset+' '+action+' 거래 상세');
  const display=(amount>0?'+':'−')+nf.format(Math.abs(amount))+'원';
  open.addEventListener('click',()=>{
    $('#asset-title').textContent=asset+' '+action;
    $('#asset-kind').textContent='거래 명세 · TX-'+(123-index);
    $('#asset-desc').textContent=asset+' 계정의 거래가 완료되었습니다.';
    const dl=$('#asset-data');dl.replaceChildren();
    for(const [label,v] of [['거래일',date],['구분',action],['거래 금액',display],['상태','처리 완료']])dl.append(element('dt',label),element('dd',v));
  });
  td.append(open);tr.append(element('td',date),td,element('td',display,'amount '+(amount>0?'positive':'negative')));$('#ledger').append(tr);
}
$('#period').addEventListener('change',period);$('#asset-filter').addEventListener('change',displayHoldings);
function exportCsv(filename,rows,notice){
  const csv=rows.map(row=>row.join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=filename;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('#finance-note').textContent=notice;shell.state('success');shell.notice(notice);
}
$('#export').addEventListener('click',()=>{
  const rows=[['평가일','자산','구분','평가액(원)','비중'],...holdings.map(h=>['11.30',h.name,h.kind,value(h),share(value(h))]),['11.30','합계','',total,'100%']];
  exportCsv('모아-자산명세-11월30일.csv',rows,'보유 자산 4건을 CSV로 내보냈습니다.');
});
$('#export-trades').addEventListener('click',()=>{
  exportCsv('모아-최근거래-11월30일.csv',[['날짜','계정','거래','금액(원)'],...tx],'최근 거래 3건을 CSV로 내보냈습니다.');
});
period();displayHoldings();
