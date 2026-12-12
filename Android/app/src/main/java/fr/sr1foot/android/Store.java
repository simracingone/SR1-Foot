package fr.sr1foot.android;

import android.content.Context;
import android.util.AtomicFile;
import android.util.JsonWriter;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Local Android data. PC snapshots can be imported without opening their source files. */
public final class Store {
    public static final String[] COLLECTIONS = {"clubs","teams","players","matches","formations","seasons","standings"};
    private final AtomicFile file;
    private JSONObject data;
    private final Map<String,Map<String,Integer>> statsCache=new HashMap<>();

    public Store(Context context) throws Exception {
        file = new AtomicFile(new File(context.getFilesDir(), "sr1-foot.json"));
        if (file.getBaseFile().exists() || new File(file.getBaseFile()+".bak").exists()) {
            try (InputStream in=file.openRead()) { data = new JSONObject(new String(readStream(in,64*1024*1024), StandardCharsets.UTF_8)); }
            validate(data);
        } else { data=empty(); persist(); }
    }
    public static JSONObject object(String... pairs) {
        JSONObject o=new JSONObject();
        for(int i=0;i<pairs.length;i+=2) put(o,pairs[i],pairs[i+1]);
        return o;
    }
    public static void put(JSONObject o,String key,Object value) { try{o.put(key,value);}catch(JSONException e){throw new IllegalArgumentException(e);} }
    public static JSONObject cloneObject(JSONObject o) {
        JSONObject copy=new JSONObject();
        for(Iterator<String> keys=o.keys();keys.hasNext();){String key=keys.next();put(copy,key,copyValue(o.opt(key)));}
        return copy;
    }
    private static Object copyValue(Object value){
        if(value instanceof JSONObject)return cloneObject((JSONObject)value);
        if(value instanceof JSONArray){
            JSONArray source=(JSONArray)value,copy=new JSONArray();
            for(int i=0;i<source.length();i++)copy.put(copyValue(source.opt(i)));
            return copy;
        }
        return value;
    }
    public static JSONObject empty() {
        JSONObject o=new JSONObject();
        for(String key:COLLECTIONS) put(o,key,new JSONArray());
        put(o,"settings",new JSONArray().put(new JSONObject()));
        return o;
    }
    private static void validate(JSONObject o) throws Exception {
        for(String key:COLLECTIONS) {
            if(!(o.opt(key) instanceof JSONArray)) throw new IOException("Collection invalide : "+key);
            Set<String> ids=new HashSet<>();
            for(JSONObject record:list(o.optJSONArray(key))) {
                if(record.optString("id").isEmpty() || !ids.add(record.optString("id"))) throw new IOException("Identifiant absent ou dupliqué : "+key);
            }
            if(list(o.optJSONArray(key)).size()!=o.optJSONArray(key).length())throw new IOException("Fiche invalide : "+key);
        }
        if(!(o.opt("settings") instanceof JSONArray) || o.optJSONArray("settings").optJSONObject(0)==null)throw new IOException("Paramètres invalides");
    }
    public static List<JSONObject> list(JSONArray a) {
        List<JSONObject> result=new ArrayList<>();
        if(a!=null)for(int i=0;i<a.length();i++){JSONObject o=a.optJSONObject(i);if(o!=null)result.add(o);}
        return result;
    }
    public List<JSONObject> all(String key){return list(data.optJSONArray(key));}
    public JSONObject find(String key,String id){for(JSONObject o:all(key))if(id.equals(o.optString("id")))return o;return null;}
    public JSONObject settings(){return data.optJSONArray("settings").optJSONObject(0);}
    public void setting(String key,Object value) throws Exception {JSONObject next=cloneObject(data);put(next.optJSONArray("settings").optJSONObject(0),key,value);commit(next);}
    public void save(String key,JSONObject record) throws Exception {
        JSONObject next=cloneObject(data);upsert(next,key,record);commit(next);
    }
    private static void upsert(JSONObject data,String key,JSONObject record){JSONArray result=new JSONArray();boolean found=false;for(JSONObject old:list(data.optJSONArray(key))){if(old.optString("id").equals(record.optString("id"))){result.put(cloneObject(record));found=true;}else result.put(old);}if(!found)result.put(cloneObject(record));put(data,key,result);}
    public void saveComposition(JSONObject record)throws Exception{
        JSONObject next=cloneObject(data);upsert(next,"formations",record);
        for(JSONObject match:list(next.optJSONArray("matches"))){
            if(!record.optString("matchId").equals(match.optString("id")))continue;
            if(!match.optBoolean("liveStarted")&&!"played".equals(match.optString("status")))put(match,"participantIds",record.optJSONArray("participantIds"));
            break;
        }
        commit(next);
    }
    private void commit(JSONObject next) throws IOException {writeJson(file,next);data=next;statsCache.clear();}
    private void persist() throws IOException {writeJson(file,data);}
    private static void writeJson(AtomicFile file,JSONObject data) throws IOException {
        FileOutputStream out=null;
        try {
            out=file.startWrite();
            JsonWriter writer=new JsonWriter(new BufferedWriter(new OutputStreamWriter(out,StandardCharsets.UTF_8)));
            writeValue(writer,data);writer.flush();
            file.finishWrite(out);out=null;
        }finally{if(out!=null)file.failWrite(out);}
    }
    private static void writeValue(JsonWriter writer,Object value) throws IOException {
        if(value==null||value==JSONObject.NULL)writer.nullValue();
        else if(value instanceof JSONObject){
            JSONObject o=(JSONObject)value;writer.beginObject();
            for(Iterator<String> keys=o.keys();keys.hasNext();){String key=keys.next();writer.name(key);writeValue(writer,o.opt(key));}
            writer.endObject();
        }else if(value instanceof JSONArray){
            JSONArray a=(JSONArray)value;writer.beginArray();
            for(int i=0;i<a.length();i++)writeValue(writer,a.opt(i));
            writer.endArray();
        }else if(value instanceof Number)writer.value((Number)value);
        else if(value instanceof Boolean)writer.value((Boolean)value);
        else writer.value(value.toString());
    }
    public String export() throws JSONException {
        return backupBundle().toString(2);
    }
    private JSONObject backupBundle(){JSONObject bundle=object("format","sr1-foot-android-backup");put(bundle,"version",1);put(bundle,"data",data);return bundle;}
    public void importBackup(String text) throws Exception {
        commit(parseBackup(new JSONObject(text)));
    }
    private JSONObject parseBackup(JSONObject bundle) throws Exception {
        String format=bundle.optString("format");
        if(!Arrays.asList("sr1-foot-android-backup","stadium-club-transfer","sr1-foot-mobile-preparation").contains(format)||bundle.optInt("version")!=1)throw new IOException("Sauvegarde SR1 Foot non reconnue");
        JSONObject next=cloneObject(bundle.getJSONObject("data"));
        for(String key:COLLECTIONS)if(!next.has(key))put(next,key,new JSONArray());
        if(next.opt("settings") instanceof JSONObject)put(next,"settings",new JSONArray().put(next.optJSONObject("settings")));
        if(next.optJSONArray("settings")==null||next.optJSONArray("settings").length()==0)put(next,"settings",new JSONArray().put(new JSONObject()));
        JSONObject assets=next.optJSONObject("_assets");if(assets==null)assets=new JSONObject();
        for(JSONObject asset:list(bundle.optJSONArray("assets")))put(assets,asset.optString("path"),asset.optString("base64"));
        put(next,"_assets",assets);
        validate(next);return next;
    }
    /** PC values replace matching IDs; Android-only records are retained, with a backup first. */
    public String mergePcBackup(String text) throws Exception {
        return mergePcBackup(new JSONObject(text));
    }
    String mergePcBackup(JSONObject bundle) throws Exception {
        JSONObject incoming=parseBackup(bundle),next=cloneObject(data);
        for(String key:COLLECTIONS)for(JSONObject record:list(incoming.optJSONArray(key)))upsert(next,key,record);
        put(next,"settings",incoming.optJSONArray("settings"));
        JSONObject assets=next.optJSONObject("_assets");if(assets==null)assets=new JSONObject();
        JSONObject imported=incoming.optJSONObject("_assets");if(imported!=null)for(Iterator<String> it=imported.keys();it.hasNext();){String key=it.next();put(assets,key,imported.optString(key));}put(next,"_assets",assets);
        validate(next);
        String backupName="before-pc-import-"+System.currentTimeMillis()+".json";
        AtomicFile backup=new AtomicFile(new File(file.getBaseFile().getParentFile(),backupName));
        writeJson(backup,backupBundle());
        commit(next);return backupName;
    }
    public String teamId(){String id=settings().optString("activeTeamId");return find("teams",id)!=null?id:all("teams").isEmpty()?"":all("teams").get(0).optString("id");}
    public String seasonId(){JSONObject map=settings().optJSONObject("activeSeasons");return map==null?"":map.optString(teamId());}
    public List<JSONObject> teamRecords(String key) {
        List<JSONObject> result=new ArrayList<>();
        for(JSONObject o:all(key)){
            boolean team=key.equals("matches")?(o.optString("teamId").isEmpty()||teamId().equals(o.optString("teamId")))&&(ownClub().equals(o.optString("homeClubId"))||ownClub().equals(o.optString("awayClubId"))):teamId().equals(o.optString("teamId"));
            if(team&&seasonId().equals(o.optString("seasonId")))result.add(o);
        }
        return result;
    }
    public List<JSONObject> roster(){
        List<JSONObject> result=new ArrayList<>();
        for(JSONObject p:all("players")){
            boolean member=teamId().equals(p.optString("teamId"));JSONArray teams=p.optJSONArray("teamIds");
            if(teams!=null)for(int i=0;i<teams.length();i++)member|=teamId().equals(teams.optString(i));
            JSONObject seasons=p.optJSONObject("teamSeasons");String season=seasons!=null&&seasons.has(teamId())?seasons.optString(teamId()):teamId().equals(p.optString("teamId"))?p.optString("seasonId"):"";
            if(member&&seasonId().equals(season))result.add(p);
        }
        result.sort(Comparator.comparing(Store::name));return result;
    }
    public static String id(){return UUID.randomUUID().toString();}
    public static byte[] readStream(InputStream in,int max)throws IOException{ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buffer=new byte[8192];int count;while((count=in.read(buffer))!=-1){if(out.size()+count>max)throw new IOException("Fichier trop volumineux");out.write(buffer,0,count);}return out.toByteArray();}
    public static String name(JSONObject p){if(p==null)return "À définir";String nick=p.optString("nickname").trim();if(!nick.isEmpty())return nick;String full=(p.optString("firstName")+" "+p.optString("lastName")).trim();return full.isEmpty()?p.optString("name","Joueur"):full;}
    private String availabilityStatus(JSONObject player){
        JSONObject byTeam=player.optJSONObject("availabilityByTeam");
        JSONObject availability=byTeam==null?null:byTeam.optJSONObject(teamId());
        return availability==null?"":availability.optString("status");
    }
    public boolean injured(JSONObject player){
        if(player==null)return false;
        String status=availabilityStatus(player);
        return status.isEmpty()?stats(player).getOrDefault("injuries",0)>0:"injured".equals(status);
    }
    public boolean selectableForFormation(JSONObject player){
        if(player==null)return false;
        String status=availabilityStatus(player);
        return !"suspended".equals(status)&&!"unavailable".equals(status)&&!injured(player);
    }
    public String clubName(String id){JSONObject c=find("clubs",id);return c==null?"Club à définir":c.optString("name");}
    public String imageData(String path){if(path.startsWith("data:"))return path.substring(path.indexOf(',')+1);JSONObject assets=data.optJSONObject("_assets");return assets==null?"":assets.optString(path);}
    public String ownClub(){JSONObject team=find("teams",teamId());return team==null?"":team.optString("clubId");}
    public List<JSONObject> events(JSONObject m){
        if(m.optJSONArray("timeline")!=null)return list(m.optJSONArray("timeline"));
        if(m.optJSONArray("events")!=null)return list(m.optJSONArray("events"));
        List<JSONObject> result=new ArrayList<>();int i=0;
        for(JSONObject goal:list(m.optJSONArray("goalEvents"))){JSONObject e=object("id","legacy-goal-"+i++,"type","goal","clubId",ownClub(),"playerId",goal.optString("scorerId"),"relatedPlayerId",goal.optString("assistId"));put(e,"legacy",true);result.add(e);}
        i=0;for(JSONObject card:list(m.optJSONArray("cardEvents"))){String type=card.optString("type");if(!Arrays.asList("yellowCards","redCards","whiteCards").contains(type))continue;type=type.equals("yellowCards")?"yellow":type.equals("redCards")?"red":"white";JSONObject e=object("id","legacy-card-"+i++,"type",type,"clubId",ownClub(),"playerId",card.optString("playerId"));put(e,"legacy",true);result.add(e);}
        return result;
    }
    public int[] liveScore(JSONObject match){
        int[] score={0,0};for(JSONObject e:events(match)){if(!Arrays.asList("goal","penaltyGoal","ownGoal").contains(e.optString("type")))continue;String club=e.optString("clubId");if(!club.equals(match.optString("homeClubId"))&&!club.equals(match.optString("awayClubId")))continue;boolean home=club.equals(match.optString("homeClubId"));if(e.optString("type").equals("ownGoal"))home=!home;score[home?0:1]++;}return score;
    }
    private void scoreDelta(JSONObject match,JSONObject event,int sign){
        if(event==null||!Arrays.asList("goal","penaltyGoal","ownGoal").contains(event.optString("type")))return;
        String club=event.optString("clubId");if(!club.equals(match.optString("homeClubId"))&&!club.equals(match.optString("awayClubId")))return;
        boolean home=club.equals(match.optString("homeClubId"));if(event.optString("type").equals("ownGoal"))home=!home;
        String key=home?"homeScore":"awayScore";put(match,key,Math.max(0,match.optInt(key)+sign));if(!match.has("homeScore")||match.isNull("homeScore"))put(match,"homeScore",0);if(!match.has("awayScore")||match.isNull("awayScore"))put(match,"awayScore",0);
    }
    public void editEvent(JSONObject match,JSONObject event,String deletedId,boolean updateScore)throws Exception{
        JSONObject copy=cloneObject(match);JSONArray timeline=new JSONArray();JSONObject previous=null;
        String id=event==null?deletedId:event.optString("id");boolean found=false;
        for(JSONObject old:events(copy)){if(id.equals(old.optString("id"))){previous=cloneObject(old);found=true;if(event!=null)timeline.put(cloneObject(event));}else timeline.put(old);}
        if(event!=null&&!found)timeline.put(cloneObject(event));
        if(event==null&&!found)throw new IOException("Ce fait n’existe plus.");
        JSONObject undo=new JSONObject();put(undo,"event",event==null?JSONObject.NULL:cloneObject(event));put(undo,"previous",previous==null?JSONObject.NULL:previous);
        put(undo,"nativeScores",new JSONObject().put("homeScore",copy.opt("homeScore")).put("awayScore",copy.opt("awayScore")));
        JSONArray oldParticipants=copy.optJSONArray("participantIds");put(undo,"nativeParticipants",oldParticipants==null?new JSONArray():new JSONArray(oldParticipants.toString()));
        put(copy,"timeline",timeline);copy.remove("events");put(copy,"goalEvents",new JSONArray());put(copy,"cardEvents",new JSONArray());
        if(updateScore){scoreDelta(copy,previous,-1);scoreDelta(copy,event,1);}
        if(event!=null){Set<String> ids=new LinkedHashSet<>();if(oldParticipants!=null)for(int i=0;i<oldParticipants.length();i++)ids.add(oldParticipants.optString(i));if(ownClub().equals(event.optString("clubId"))){if(!event.optString("playerId").isEmpty())ids.add(event.optString("playerId"));if(!event.optString("relatedPlayerId").isEmpty())ids.add(event.optString("relatedPlayerId"));}put(copy,"participantIds",new JSONArray(ids));}
        JSONArray history=new JSONArray();List<JSONObject> oldHistory=list(copy.optJSONArray("liveUndo"));for(int i=Math.max(0,oldHistory.size()-39);i<oldHistory.size();i++)history.put(oldHistory.get(i));history.put(undo);put(copy,"liveUndo",history);save("matches",copy);
    }
    public boolean canUndo(JSONObject match){JSONArray history=match.optJSONArray("liveUndo");return history!=null&&history.length()>0&&history.optJSONObject(history.length()-1)!=null&&history.optJSONObject(history.length()-1).has("nativeScores");}
    public void undoEvent(JSONObject match)throws Exception{
        if(!canUndo(match))throw new IOException("Aucune saisie Android à annuler.");
        JSONObject copy=cloneObject(match);JSONArray history=copy.optJSONArray("liveUndo");JSONObject undo=history.getJSONObject(history.length()-1),event=undo.optJSONObject("event"),previous=undo.optJSONObject("previous");
        String id=event!=null?event.optString("id"):previous.optString("id");JSONArray timeline=new JSONArray();for(JSONObject item:events(copy))if(!id.equals(item.optString("id")))timeline.put(item);if(previous!=null)timeline.put(previous);
        put(copy,"timeline",timeline);JSONObject scores=undo.getJSONObject("nativeScores");for(String key:new String[]{"homeScore","awayScore"}){if(scores.has(key)&&!scores.isNull(key))put(copy,key,scores.opt(key));else copy.remove(key);}
        put(copy,"participantIds",undo.getJSONArray("nativeParticipants"));history.remove(history.length()-1);save("matches",copy);
    }
    static Object javaValue(Object value){
        if(value==null||value==JSONObject.NULL)return null;
        if(value instanceof JSONObject){Map<String,Object> map=new LinkedHashMap<>();JSONObject o=(JSONObject)value;for(Iterator<String> it=o.keys();it.hasNext();){String key=it.next();map.put(key,javaValue(o.opt(key)));}return map;}
        if(value instanceof JSONArray){List<Object> list=new ArrayList<>();JSONArray a=(JSONArray)value;for(int i=0;i<a.length();i++)list.add(javaValue(a.opt(i)));return list;}
        return value;
    }
    @SuppressWarnings("unchecked")
    public Map<String,Integer> stats(JSONObject p){
        String key=teamId()+":"+seasonId()+":"+(p==null?"":p.optString("id"));Map<String,Integer> cached=statsCache.get(key);if(cached!=null)return cached;
        List<Map<String,Object>> matches=new ArrayList<>();for(JSONObject match:teamRecords("matches"))matches.add((Map<String,Object>)javaValue(match));
        Map<String,Integer> result=StatsEngine.calculate((Map<String,Object>)javaValue(p==null?new JSONObject():p),matches,teamId(),ownClub());
        result=Collections.unmodifiableMap(result);statsCache.put(key,result);return result;
    }
}
