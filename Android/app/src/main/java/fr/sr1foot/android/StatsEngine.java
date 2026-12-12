package fr.sr1foot.android;

import java.util.*;

/** PC statistics rules, independent of Android so parity can be tested on Windows. */
public final class StatsEngine {
    private StatsEngine() {}
    @SuppressWarnings("unchecked") static Map<String,Object> map(Object value){return value instanceof Map?(Map<String,Object>)value:new LinkedHashMap<>();}
    @SuppressWarnings("unchecked") static List<Object> list(Object value){return value instanceof List?(List<Object>)value:Collections.emptyList();}
    static String str(Object value){return value==null?"":String.valueOf(value);}
    static int num(Object value){try{return value instanceof Number?((Number)value).intValue():Integer.parseInt(str(value));}catch(Exception e){return 0;}}
    private static boolean validScore(Object value){if(!(value instanceof Number))return false;double n=((Number)value).doubleValue();return Double.isFinite(n)&&n>=0&&n==Math.floor(n);}
    private static void add(Map<String,Integer> totals,String key,int count){totals.put(key,totals.getOrDefault(key,0)+count);}
    private static Map<String,Integer> player(Map<String,Map<String,Integer>> metrics,String id){return metrics.computeIfAbsent(id,k->new LinkedHashMap<>());}

    public static List<Map<String,Object>> events(Map<String,Object> match,String club){
        List<Map<String,Object>> result=new ArrayList<>();String key=match.get("timeline") instanceof List?"timeline":match.get("events") instanceof List?"events":"";
        if(!key.isEmpty()){for(Object value:list(match.get(key)))result.add(map(value));return result;}
        int index=0;
        for(Object value:list(match.get("goalEvents"))){Map<String,Object> old=map(value),event=new LinkedHashMap<>();event.put("id","legacy-goal-"+index++);event.put("type","goal");event.put("clubId",club);event.put("playerId",old.get("scorerId"));event.put("relatedPlayerId",old.get("assistId"));event.put("legacy",true);result.add(event);}
        index=0;for(Object value:list(match.get("cardEvents"))){Map<String,Object> old=map(value);String type=str(old.get("type"));if(!Arrays.asList("yellowCards","redCards","whiteCards").contains(type))continue;Map<String,Object> event=new LinkedHashMap<>();event.put("id","legacy-card-"+index++);event.put("type",type.equals("yellowCards")?"yellow":type.equals("redCards")?"red":"white");event.put("clubId",club);event.put("playerId",old.get("playerId"));event.put("legacy",true);result.add(event);}
        return result;
    }
    public static Map<String,Map<String,Integer>> metrics(Map<String,Object> match,String club){
        Map<String,Map<String,Integer>> result=new LinkedHashMap<>();for(Object id:list(match.get("participantIds")))if(!str(id).isEmpty())player(result,str(id));
        for(Map<String,Object> event:events(match,club)){
            String type=str(event.get("type"));if(type.equals("yellowCard"))type="yellow";if(type.equals("redCard"))type="red";
            PcReference.Event definition=PcReference.EVENTS.get(type);String id=str(event.get("playerId")),related=str(event.get("relatedPlayerId"));
            if(type.equals("assist")){if(club.equals(str(event.get("clubId")))&&!id.isEmpty())add(player(result,id),"assists",1);continue;}
            if(definition==null||!club.equals(str(event.get("clubId"))))continue;
            if(!id.isEmpty()){
                for(String metric:Boolean.TRUE.equals(event.get("legacy"))&&type.equals("goal")?new String[]{"goals"}:definition.metrics)add(player(result,id),metric,1);
                player(result,id);
            }
            if(!related.isEmpty()&&!related.equals(id)){
                if(definition.mode.equals("assist"))add(player(result,related),"assists",1);
                if(definition.mode.equals("substitution")){
                    add(player(result,related),"substitutionsOut",1);
                    if(Boolean.TRUE.equals(event.get("injuryRelated")))add(player(result,related),"injuries",1);
                }
            }
        }
        for(Object value:list(match.get("performanceEvents"))){Map<String,Object> record=map(value);String id=str(record.get("playerId"));if(id.isEmpty())continue;Map<String,Integer> totals=player(result,id);for(String field:PcReference.PERFORMANCE){int n=num(record.get(field));totals.put(field,field.equals("coachAdjustment")?n:Math.max(totals.getOrDefault(field,0),n));}}
        for(Object value:list(match.get("keeperDuels"))){Map<String,Object> record=map(value);String id=str(record.get("keeperId"));if(id.isEmpty())continue;Map<String,Integer> totals=player(result,id);totals.put("keeperWon",Math.max(totals.getOrDefault("keeperWon",0),num(record.get("won"))));totals.put("keeperLost",Math.max(totals.getOrDefault("keeperLost",0),num(record.get("lost"))));}
        return result;
    }
    private static Map<String,Integer> playingTime(Map<String,Object> match,String club){
        if(!(match.get("liveLineup") instanceof Map)||!(match.get("liveClock") instanceof Map))return null;
        Map<String,Object> clock=map(match.get("liveClock"));if(!"ended".equals(str(clock.get("phase"))))return null;
        int end=num(clock.get("elapsedSeconds")),half=num(clock.getOrDefault("halfMinutes",45))*60;
        Map<String,Integer> active=new LinkedHashMap<>(),totals=new LinkedHashMap<>();
        for(Object id:list(map(match.get("liveLineup")).get("starters"))){active.put(str(id),0);totals.put(str(id),0);}
        List<Map<String,Object>> changes=new ArrayList<>();for(Map<String,Object> e:events(match,club))if(club.equals(str(e.get("clubId")))&&Arrays.asList("substitution","playerEnter","playerExit").contains(str(e.get("type"))))changes.add(e);
        changes.sort(Comparator.comparingInt(e->eventElapsed(e,clock,half,end)));
        for(Map<String,Object> e:changes){int seconds=eventElapsed(e,clock,half,end);String id=str(e.get("playerId")),type=str(e.get("type"));
            String leave=type.equals("substitution")?str(e.get("relatedPlayerId")):type.equals("playerExit")?id:"";
            if(active.containsKey(leave)){add(totals,leave,seconds-active.remove(leave));}
            if(!type.equals("playerExit")&&!id.isEmpty()&&!active.containsKey(id)){active.put(id,seconds);totals.putIfAbsent(id,0);}
        }
        for(String id:active.keySet())add(totals,id,end-active.get(id));return totals;
    }
    private static int eventElapsed(Map<String,Object> event,Map<String,Object> clock,int half,int end){
        int displayed=(num(event.get("minute"))+num(event.get("added")))*60;
        int elapsed=event.containsKey("elapsedSeconds")?num(event.get("elapsedSeconds")):clock.get("firstEndSeconds")!=null&&displayed>half?num(clock.get("firstEndSeconds"))+displayed-half:displayed;
        return Math.min(end,elapsed);
    }
    public static Map<String,Integer> calculate(Map<String,Object> p,List<Map<String,Object>> matches,String team,String club){
        Map<String,Integer> result=new LinkedHashMap<>();Map<String,Object> perTeam=map(p.get("manualStatsByTeam"));
        Map<String,Object> baseline=perTeam.containsKey(team)?map(perTeam.get(team)):team.equals(str(p.get("teamId")))?map(p.get("manualStats")):new LinkedHashMap<>();
        for(String key:PcReference.METRICS.keySet())result.put(key,num(baseline.get(key)));
        for(String key:baseline.keySet())result.put(key,num(baseline.get(key)));
        String through=str(map(p.get("manualStatsThroughByTeam")).get(team)),id=str(p.get("id"));
        for(Map<String,Object> match:matches){
            String forfeitSide = str(match.get("forfeitSide"));
            if ("home".equals(forfeitSide) || "away".equals(forfeitSide)) continue;
            if(!"played".equals(str(match.get("status")))||!"Championnat".equals(str(match.get("competition")))||!validScore(match.get("homeScore"))||!validScore(match.get("awayScore")))continue;
            Map<String,Integer> metrics=metrics(match,club).get(id);if(metrics==null)continue;
            Map<String,Integer> delta=new LinkedHashMap<>(metrics);Map<String,Integer> time=playingTime(match,club);
            boolean home=club.equals(str(match.get("homeClubId")));int own=num(match.get(home?"homeScore":"awayScore")),other=num(match.get(home?"awayScore":"homeScore"));
            if(time==null||time.containsKey(id)){add(delta,"matchesPlayed",1);add(delta,own>other?"wins":own<other?"losses":"draws",1);String position=str(p.get("position"));if(position.equals("G")||position.equals("Gardien")){add(delta,"goalsConceded",other);if(other==0)add(delta,"cleanSheets",1);}}
            if(time!=null&&time.containsKey(id))add(delta,"secondsPlayed",time.get(id));
            boolean covered=!through.isEmpty()&&!str(match.get("date")).isEmpty()&&str(match.get("date")).compareTo(through)<=0;
            for(String key:delta.keySet())if(!covered||!baseline.containsKey(key)||baseline.get(key)==null||str(baseline.get(key)).isEmpty())add(result,key,delta.get(key));
            if(metrics.containsKey("coachAdjustment"))add(result,"coachMatches",1);
        }
        result.put("matches",result.getOrDefault("matchesPlayed",0));result.put("yellowCard",result.getOrDefault("yellowCards",0));result.put("redCard",result.getOrDefault("redCards",0));result.put("save",result.getOrDefault("saves",0));result.put("tackle",result.getOrDefault("tackles",0));result.put("recovery",result.getOrDefault("recoveries",0));return result;
    }
}
