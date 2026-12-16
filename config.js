const fields=[
['个人情况',['age','当前年龄',22,0,89,'岁'],['start','开始工作年龄',22,14,90,'岁'],['end','目标年龄',55,1,100,'岁'],['seed','初始资产',50000,0,10000000,'元'],['salary','起始税后月薪',10000,0,100000,'元'],['cost','每月生活支出',4500,0,50000,'元']],
['职业发展',['raise','常规工资年增长率',3,-10,20,'%'],['period','升职周期',5,0,20,'年'],['bonus','升职额外加薪',10,0,80,'%'],['cap','月薪上限',0,0,500000,'元']],
['投资策略',['ndx','纳指预期年化收益',9,-30,30,'%'],['sp','标普预期年化收益',7,-30,30,'%'],['save','结余投资比例',90,0,100,'%'],['initial','初始资产投资比例',100,0,100,'%']],
['经济环境',['cpi','预期年通胀率',2,-5,15,'%'],['living','生活成本年增长率',2,-5,20,'%'],['fee','年化投资费用率',0.2,0,5,'%']]]
const inputs=fields.flatMap(g=>g.slice(1))
const demo={...Object.fromEntries(inputs.map(([k,,v])=>[k,v])),link:true,seedMix:60,flowMix:60,growth:[],saving:[],events:[],overseas:50,reinvest:false}
if(typeof module!=='undefined') module.exports=demo
