package fr.sr1foot.android;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.Intent;
import android.os.Bundle;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.UUID;

/** Platform-only instrumentation: isolated test files, no third-party test service. */
public final class NativeTestRunner extends Instrumentation {
    private int failed;
    private int current;
    private final int total=7;
    private Store store;
    private MainActivity activity;
    private Bundle arguments;
    interface TestCase {void run() throws Exception;}

    @Override public void onCreate(Bundle args){super.onCreate(args);arguments=args;start();}
    private void check(boolean valid,String message){if(!valid)throw new AssertionError(message);}
    private void test(String name,TestCase test){
        Bundle status=new Bundle();status.putString("class",getClass().getName());status.putString("test",name);status.putInt("current",++current);status.putInt("numtests",total);sendStatus(1,status);
        try{test.run();sendStatus(0,status);}catch(Throwable e){failed++;status.putString("stack",android.util.Log.getStackTraceString(e));sendStatus(-2,status);}
    }
    private Store isolated() throws Exception {
        File directory=new File(getTargetContext().getFilesDir(),"native-tests/"+UUID.randomUUID());
        if(!directory.mkdirs())throw new java.io.IOException("Test directory unavailable");
        Context context=new ContextWrapper(getTargetContext()){@Override public File getFilesDir(){return directory;}};
        return new Store(context);
    }
    @Override public void onStart(){
        if(arguments!=null&&"true".equals(arguments.getString("importPc"))){importPc();return;}
        test("localStorageAndSeasons",()->{
            store=isolated();store.save("clubs",Store.object("id","club","name","Club test"));store.save("clubs",Store.object("id","other","name","Adversaire"));store.save("teams",Store.object("id","team","name","Équipe test","clubId","club"));store.setting("activeTeamId","team");
            for(int i=0;i<18;i++)store.save("players",Store.object("id","p"+i,"firstName","Joueur","lastName",String.valueOf(i),"teamId","team","seasonId","","position",i==0?"G":"MC"));
            store.save("players",Store.object("id","other-season","firstName","Autre saison","teamId","team","seasonId","2027"));check(store.roster().size()==18,"Season separation failed");
        });
        test("backupRoundTripAndInvalidImport",()->{
            Store copy=isolated();copy.importBackup(store.export());check(copy.roster().size()==18,"Backup lost players");String before=copy.export();boolean rejected=false;try{copy.importBackup("{\"format\":\"invalid\",\"version\":1}");}catch(Exception expected){rejected=true;}check(rejected,"Invalid backup accepted");check(before.equals(copy.export()),"Invalid import changed data");
            copy.save("clubs",Store.object("id","android-only","name","Club Android"));String backup=copy.mergePcBackup(store.export());check(copy.find("clubs","android-only")!=null,"Merge removed Android-only data");check(copy.find("clubs","club")!=null,"Merge lost PC club");check(new File(getTargetContext().getFilesDir(),backup).getName().startsWith("before-pc-import-"),"Missing backup name");check(copy.roster().size()==18,"Merge changed player count");
        });
        test("injuriesPreserveSavedFormations",()->{
            JSONObject player=Store.cloneObject(store.find("players","p0"));Store.put(player,"availabilityByTeam",new JSONObject().put("team",new JSONObject().put("status","injured")));store.save("players",player);
            JSONObject formation=Store.object("id","formation","teamId","team","seasonId","","matchId","match","captainId","p0");Store.put(formation,"assignments",new JSONObject().put("0-0","p0"));Store.put(formation,"benchIds",new JSONArray().put("p1"));store.save("formations",formation);
            check(store.injured(store.find("players","p0")),"Injury not detected");check("p0".equals(store.find("formations","formation").getJSONObject("assignments").optString("0-0")),"Injury changed saved lineup");
        });
        test("matchStatsAndScores",()->{
            JSONObject match=Store.object("id","match","teamId","team","seasonId","","homeClubId","club","awayClubId","other","date","2026-12-08","status","played","competition","Championnat");Store.put(match,"homeScore",2);Store.put(match,"awayScore",1);Store.put(match,"participantIds",new JSONArray().put("p0"));Store.put(match,"events",new JSONArray().put(Store.object("id","goal","type","goal","playerId","p0","clubId","club")));store.save("matches",match);
            check(store.stats(store.find("players","p0")).get("goals")==1,"Goal statistics incorrect");check(store.stats(store.find("players","p0")).get("wins")==1,"Win statistics incorrect");
        });
        test("eventCorrectionAndUndoPreserveHistory",()->{
            Store copy=isolated();copy.importBackup(store.export());
            String formation=copy.find("formations","formation").toString();JSONObject match=copy.find("matches","match");
            JSONObject action=Store.object("id","new-goal","type","goal","playerId","p1","clubId","club");
            copy.editEvent(match,action,"",false);match=copy.find("matches","match");
            check(match.optInt("homeScore")==2,"Historical correction changed score despite unchecked option");check(copy.events(match).size()==2,"Correction lost historical event");check(copy.canUndo(match),"Correction cannot be undone");
            JSONObject linked=Store.cloneObject(action);Store.put(linked,"relatedPlayerId","p2");copy.editEvent(match,linked,"",false);match=copy.find("matches","match");
            check(copy.stats(copy.find("players","p2")).get("assists")==1,"Assist correction missing from statistics");
            copy.undoEvent(match);match=copy.find("matches","match");check(copy.stats(copy.find("players","p2")).get("assists")==0,"Undo did not invalidate stats");
            copy.undoEvent(match);match=copy.find("matches","match");check(copy.events(match).size()==1,"Undo failed to restore original event set");check(match.optInt("homeScore")==2,"Undo changed historical result");
            copy.editEvent(match,action,"",true);match=copy.find("matches","match");check(match.optInt("homeScore")==3,"Explicit score update failed");copy.undoEvent(match);check(copy.find("matches","match").optInt("homeScore")==2,"Undo failed to restore explicit score");
            match=copy.find("matches","match");copy.editEvent(match,linked,"",true);match=copy.find("matches","match");
            check(match.optInt("homeScore")==3&&copy.stats(copy.find("players","p2")).get("assists")==1,"One goal must update the score and its assist together");
            copy.undoEvent(match);match=copy.find("matches","match");
            check(match.optInt("homeScore")==2&&copy.stats(copy.find("players","p2")).get("assists")==0,"One undo must remove both the goal and its assist");
            JSONObject change=Store.object("id","injury-sub","type","substitution","clubId","club","playerId","p2","relatedPlayerId","p1");
            Store.put(change,"injuryRelated",true);
            copy.editEvent(match,change,"",false);match=copy.find("matches","match");
            check(copy.stats(copy.find("players","p1")).get("injuries")==1,"Injury replacement must credit the outgoing player");
            JSONObject recovered=Store.cloneObject(copy.find("players","p1"));
            Store.put(recovered,"availabilityByTeam",new JSONObject().put("team",new JSONObject().put("status","available")));
            check(copy.selectableForFormation(recovered),"A recovered player was excluded because of a past injury");
            recovered.getJSONObject("availabilityByTeam").getJSONObject("team").put("status","suspended");
            check(!copy.selectableForFormation(recovered),"A suspended player was offered for the composition");
            copy.undoEvent(match);
            check(copy.stats(copy.find("players","p1")).get("injuries")==0,"Undo must remove the linked injury");
            check(formation.equals(copy.find("formations","formation").toString()),"Editing facts changed a saved formation");
            JSONObject revisedFormation=Store.cloneObject(copy.find("formations","formation"));
            Store.put(revisedFormation,"participantIds",new JSONArray().put("p3"));
            copy.saveComposition(revisedFormation);
            check("p0".equals(copy.find("matches","match").getJSONArray("participantIds").optString(0)),"Editing composition replaced the played match participants");
        });
        test("allNativeModulesRender",()->{
            Intent intent=new Intent(getTargetContext(),MainActivity.class);intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);activity=(MainActivity)startActivitySync(intent);
            Field field=MainActivity.class.getDeclaredField("db");field.setAccessible(true);field.set(activity,store);Method navigate=MainActivity.class.getDeclaredMethod("navigate",int.class);navigate.setAccessible(true);
            Store selectionStore=isolated();selectionStore.importBackup(store.export());
            JSONObject prepared=Store.cloneObject(selectionStore.find("formations","formation"));
            Store.put(prepared,"assignments",new JSONObject());
            Store.put(prepared,"benchIds",new JSONArray().put("p1").put("p1").put("ghost"));
            selectionStore.save("formations",prepared);
            field.set(activity,selectionStore);
            try{
                Method lineup=MainActivity.class.getDeclaredMethod("lineupFor",JSONObject.class);lineup.setAccessible(true);
                JSONObject sheet=(JSONObject)lineup.invoke(activity,selectionStore.find("matches","match"));
                check(sheet.getJSONArray("starters").length()==0,"Bench or historical participants became starters");
                check(sheet.getJSONArray("bench").toString().equals(new JSONArray().put("p1").toString()),"Bench contained duplicates or missing players");
            }finally{field.set(activity,store);}
            Field modules=MainActivity.class.getDeclaredField("MODULES");modules.setAccessible(true);check(((String[])modules.get(null)).length==10,"The approved ten-module scope changed");
            for(int screen:new int[]{0,1,2,3,4,5,6,7,8,9,11}){
                final Throwable[] error={null};
                runOnMainSync(()->{
                    try{
                        navigate.invoke(activity,screen);
                        if(screen==0){
                            Field body=MainActivity.class.getDeclaredField("body");
                            body.setAccessible(true);
                            android.widget.LinearLayout content=(android.widget.LinearLayout)body.get(activity);
                            android.widget.GridLayout grid=null;
                            for(int n=0;n<content.getChildCount();n++){
                                if(content.getChildAt(n) instanceof android.widget.GridLayout)grid=(android.widget.GridLayout)content.getChildAt(n);
                            }
                            int width=activity.getResources().getConfiguration().screenWidthDp;
                            int columns=width>=840?5:width>=600?4:2;
                            check(grid!=null&&grid.getColumnCount()==columns&&grid.getChildCount()==10,"Home must fit all ten modules to the available width");
                        }
                    }catch(Throwable failure){error[0]=failure;}
                });
                if(error[0]!=null)throw new AssertionError("Screen "+screen,error[0]);
                waitForIdleSync();
            }
        });
        test("portraitPhotosKeepVerticalAspect",()->{
            Method portrait=MainActivity.class.getDeclaredMethod("portrait",JSONObject.class,int.class);portrait.setAccessible(true);final Throwable[] error={null};
            runOnMainSync(()->{try{
                android.widget.FrameLayout frame=(android.widget.FrameLayout)portrait.invoke(activity,store.find("players","p0"),0);
                frame.measure(android.view.View.MeasureSpec.makeMeasureSpec(120,android.view.View.MeasureSpec.EXACTLY),android.view.View.MeasureSpec.makeMeasureSpec(1000,android.view.View.MeasureSpec.AT_MOST));
                check(frame.getMeasuredWidth()==120&&frame.getMeasuredHeight()==160,"Portrait frame must be 3:4");
                check(((android.widget.ImageView)frame.getChildAt(0)).getScaleType()==android.widget.ImageView.ScaleType.FIT_CENTER,"Photo is cropped instead of fully visible");
            }catch(Throwable e){error[0]=e;}});if(error[0]!=null)throw new AssertionError("Portrait rendering",error[0]);
            runOnMainSync(()->activity.finish());
        });
        Bundle results=new Bundle();results.putString("stream","\nNative tests: "+(total-failed)+"/"+total+" passed\n");finish(failed==0?Activity.RESULT_OK:Activity.RESULT_CANCELED,results);
    }
    private void importPc(){
        Bundle result=new Bundle();
        try{
            File source=new File(getTargetContext().getExternalFilesDir(null),"pc-import.json");byte[] bytes;
            try(java.io.InputStream in=new java.io.FileInputStream(source)){bytes=Store.readStream(in,64*1024*1024);}
            byte[] digest=java.security.MessageDigest.getInstance("SHA-256").digest(bytes);StringBuilder hash=new StringBuilder();for(byte b:digest)hash.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
            check(hash.toString().equals(arguments.getString("expectedSha256")),"Transfer checksum mismatch");
            JSONObject bundle=new JSONObject(new String(bytes,java.nio.charset.StandardCharsets.UTF_8)),incoming=bundle.getJSONObject("data");Store target=new Store(getTargetContext());String backup=target.mergePcBackup(bundle);
            JSONObject counts=new JSONObject();
            for(String key:Store.COLLECTIONS){java.util.List<JSONObject> sourceRecords=Store.list(incoming.optJSONArray(key));for(JSONObject record:sourceRecords){JSONObject imported=target.find(key,record.optString("id"));check(imported!=null&&record.toString().equals(imported.toString()),"Record mismatch: "+key);}Store.put(counts,key,sourceRecords.size());}
            int images=0;for(JSONObject asset:Store.list(bundle.optJSONArray("assets"))){check(asset.optString("base64").equals(target.imageData(asset.optString("path"))),"Image mismatch");images++;}
            JSONObject report=new JSONObject();Store.put(report,"sourceCounts",counts);Store.put(report,"images",images);Store.put(report,"activeRosterCount",target.roster().size());Store.put(report,"allSourceRecordsPreserved",true);Store.put(report,"sha256",hash.toString());Store.put(report,"androidBackup",backup);
            try(java.io.FileOutputStream out=new java.io.FileOutputStream(new File(getTargetContext().getExternalFilesDir(null),"pc-import-report.json"))){out.write(report.toString(2).getBytes(java.nio.charset.StandardCharsets.UTF_8));}
            result.putString("stream","IMPORT_PC_OK\n"+report.toString());finish(Activity.RESULT_OK,result);
        }catch(Throwable e){result.putString("stream","IMPORT_PC_FAILED\n"+android.util.Log.getStackTraceString(e));finish(Activity.RESULT_CANCELED,result);}
    }
}
