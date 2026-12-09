/* Private host fixtures: evaluate the real PC stats() and compare with native Java. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=name=>fs.readFileSync(path.join(root,'src',name),'utf8');
const renderer=read('renderer.js'),teamModel=read('team-model.js'),fut=read('fut-cards.js');
const state={};for(const key of ['players','clubs','teams','matches','formations','seasons','standings','settings'])state[key]=fs.existsSync(path.join(root,'data',key+'.json'))?JSON.parse(fs.readFileSync(path.join(root,'data',key+'.json'),'utf8')):[];
state.settings=state.settings[0]||{};
const context=vm.createContext({state});
const source=read('player-positions.js')+teamModel.slice(0,teamModel.indexOf('function teamDescription('))+
  renderer.match(/const manualLabels = [^\n]+/)[0]+renderer.slice(renderer.indexOf('const label ='),renderer.indexOf('const club ='))+
  ['activeTeam','ownClub','activeSeasonId','roster','fixtures'].map(name=>renderer.match(new RegExp('const '+name+' = [^\\n]+'))[0]).join('\n')+
  fut.slice(0,fut.indexOf('const futLevels'))+read('match-events.js')+read('match-live.js')+
  renderer.slice(renderer.indexOf('function stats() {'),renderer.indexOf('function header('));
vm.runInContext(source,context);
const quote=s=>JSON.stringify(s).replace(/\\u2028|\\u2029/g,' ');
function java(value){if(value==null)return '(Object)null';if(typeof value==='string')return quote(value);if(typeof value==='boolean')return String(value);if(typeof value==='number')return String(value)+(Number.isInteger(value)&&Math.abs(value)>2147483647?'L':'');if(Array.isArray(value))return 'l('+value.map(java).join(',')+')';return 'm('+Object.entries(value).flatMap(([k,v])=>[quote(k),java(v)]).join(',')+')';}
const lines=['package fr.sr1foot.android;','import java.util.*;','public final class PcStatsParityTest {','static Map<String,Object> m(Object... p){Map<String,Object> r=new LinkedHashMap<>();for(int i=0;i<p.length;i+=2)r.put((String)p[i],p[i+1]);return r;}','static List<Object> l(Object... p){return Arrays.asList(p);}', 'public static void main(String[] args){int checked=0;'];
const methods=[];let cases=0;
for(const team of state.teams){
  context.state.settings.activeTeamId=team.id;
  const expected=vm.runInContext('Array.from(stats(),([id,values])=>({id,values}))',context);
  const matches=vm.runInContext('fixtures()',context);
  for(const entry of expected){
    const original=state.players.find(p=>p.id===entry.id),p={};
    for(const key of ['id','teamId','teamIds','teamSeasons','seasonId','position','manualStats','manualStatsByTeam','manualStatsThroughByTeam'])if(original[key]!==undefined)p[key]=original[key];
    const n=cases++;
    methods.push('static void c'+n+'(){Map<String,Object> p='+java(p)+';List<Map<String,Object>> matches=new ArrayList<>();'+matches.map((m,i)=>'matches.add(t'+state.teams.indexOf(team)+'m'+i+'());').join('')+'Map<String,Integer> actual=StatsEngine.calculate(p,matches,'+quote(team.id)+','+quote(team.clubId)+');Map<String,Object> expected='+java(entry.values)+';for(String key:expected.keySet())if(actual.getOrDefault(key,0)!=((Number)expected.get(key)).intValue())throw new AssertionError("PC/native mismatch: case '+n+' metric "+key+" expected "+expected.get(key)+" actual "+actual.get(key));}');
    lines.push('c'+n+'();checked++;');
  }
  matches.forEach((m,i)=>methods.push('static Map<String,Object> t'+state.teams.indexOf(team)+'m'+i+'(){return '+java(m)+';}'));
}
lines.push('System.out.println("PC/native exact statistics verified for "+checked+" team-player cases.");}',...methods,'}');
const directory=path.join(root,'Android/private/pc-parity');fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'PcStatsParityTest.java'),lines.join('\n')+'\n');
console.log(cases+' cas joueurs/équipes préparés dans Android/private uniquement.');
