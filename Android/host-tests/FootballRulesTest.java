package fr.sr1foot.android;

import java.util.*;

/** Regression scenarios for real football data, independently of an Android device. */
public final class FootballRulesTest {
    private static int assertions;
    private static Map<String,Object> obj(Object... pairs){Map<String,Object> result=new LinkedHashMap<>();for(int i=0;i<pairs.length;i+=2)result.put((String)pairs[i],pairs[i+1]);return result;}
    private static void equal(long expected,long actual,String message){assertions++;if(expected!=actual)throw new AssertionError(message+": "+actual+" != "+expected);}
    private static Map<String,Object> player(String id){return obj("id",id,"teamId","team","position","MC");}
    private static Map<String,Object> match(){return obj("id","m","status","played","competition","Championnat","homeClubId","club","awayClubId","other","homeScore",2,"awayScore",0,"date","2026-12-08","participantIds",Arrays.asList("p","a","bench"));}
    private static Map<String,Object> action(String type,String id){return obj("type",type,"clubId","club","playerId",id);}
    private static Map<String,Integer> stats(Map<String,Object> player,Map<String,Object> match){return StatsEngine.calculate(player,Arrays.asList(match),"team","club");}
    public static void main(String[] args){
        Map<String,Object> m=match();Map<String,Object> goal=action("goal","p");goal.put("relatedPlayerId","a");
        m.put("timeline",Arrays.asList(goal,action("secondYellow","p"),action("tackleWon","p")));
        m.put("goalEvents",Arrays.asList(obj("scorerId","p")));m.put("performanceEvents",Arrays.asList(obj("playerId","p","shots",4,"tackles",0)));
        equal(1,stats(player("p"),m).get("goals"),"Timeline must replace legacy goals");
        equal(4,stats(player("p"),m).get("shots"),"Performance summary must use maximum, not add twice");
        equal(1,stats(player("p"),m).get("tackles"),"Zero summary must preserve a recorded tackle");
        equal(1,stats(player("p"),m).get("yellowCards"),"Second yellow yellow metric");
        equal(1,stats(player("p"),m).get("redCards"),"Second yellow red metric");
        equal(1,stats(player("a"),m).get("assists"),"Linked goal assist");
        Map<String,Object> p=player("p");p.put("manualStatsByTeam",obj("team",obj("goals",10)));p.put("manualStatsThroughByTeam",obj("team","2026-12-08"));
        equal(10,stats(p,m).get("goals"),"Covered baseline must not double count");
        equal(1,stats(p,m).get("redCards"),"Uncovered metric must still count before baseline date");
        p.put("manualStatsByTeam",obj("other",obj("goals",99)));equal(1,stats(p,m).get("goals"),"Another team's baseline must stay separate");
        p.put("manualStats",obj("goals",25));p.put("manualStatsByTeam",obj("team",obj()));equal(1,stats(p,m).get("goals"),"Explicit empty team baseline must override legacy baseline");
        m.put("liveLineup",obj("starters",Arrays.asList("p"),"bench",Arrays.asList("a","bench")));
        m.put("liveClock",obj("phase","ended","elapsedSeconds",5520,"firstEndSeconds",2820,"halfMinutes",45));
        Map<String,Object> change=action("substitution","a");change.put("relatedPlayerId","p");change.put("minute",60);change.put("elapsedSeconds",3720);m.put("timeline",Arrays.asList(change));
        equal(3720,stats(player("p"),m).get("secondsPlayed"),"Outgoing player's actual playing time");
        equal(1800,stats(player("a"),m).get("secondsPlayed"),"Incoming player's actual playing time");
        equal(0,stats(player("bench"),m).get("matchesPlayed"),"Unused substitute must not gain an appearance");
        Map<String,Object> keeper=player("p");keeper.put("position","G");equal(1,stats(keeper,m).get("cleanSheets"),"Keeper clean sheet");
        m.put("status","planned");equal(0,stats(player("p"),m).get("matchesPlayed"),"Unplayed match");m.put("status","played");m.put("homeScore",1.5);equal(0,stats(player("p"),m).get("matchesPlayed"),"Fractional score invalid");
        m.put("homeScore",2);m.put("awayScore",null);equal(0,stats(player("p"),m).get("matchesPlayed"),"Incomplete score invalid");
        equal(60,LiveClock.elapsed(60,null,5000),"Paused clock");equal(63,LiveClock.elapsed(60,1000L,4500),"Running clock whole seconds");equal(60,LiveClock.elapsed(60,5000L,1000),"Clock time change must not subtract");
        equal(2820,LiveClock.display(2820,2820L,45,"break"),"First-half additional time at break");equal(3300,LiveClock.display(3420,2820L,45,"second"),"Second half display offset");
        if(!"55:00".equals(LiveClock.label(3300)))throw new AssertionError("Clock label");
        System.out.println("Football statistics and clock: "+assertions+" assertions passed.");
    }
}
