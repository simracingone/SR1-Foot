package fr.sr1foot.android;

import android.app.*;
import android.os.Bundle;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.util.Base64;
import android.view.*;
import android.widget.*;
import android.text.InputType;
import android.text.Editable;
import android.text.TextWatcher;
import android.text.TextUtils;
import android.content.res.ColorStateList;
import android.graphics.drawable.RippleDrawable;
import android.util.LruCache;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

/** Native Android V1: Activity and Android widgets, no browser or WebView. */
public final class MainActivity extends Activity {
    private Store db;
    private LinearLayout root, body;
    private String playerId="", rosterQuery="", clubQuery="";
    private int rosterFilter, calendarFilter=1, profileTab;
    private ScrollView bodyScroll;
    private Toast feedback;
    private String livePlayerId="";
    private final android.os.Handler clockHandler=new android.os.Handler(android.os.Looper.getMainLooper());
    private TextView clockText;
    private final Runnable clockTick=new Runnable(){public void run(){if(screen==4&&clockText!=null){JSONObject m=db.find("matches",selectedMatch);if(m!=null)clockText.setText(clockLabel(m));clockHandler.postDelayed(this,1000);}}};
    private boolean opponentMode;
    private GridLayout rosterGrid;
    private final LruCache<String,Bitmap> photos=new LruCache<String,Bitmap>(8*1024*1024){@Override protected int sizeOf(String key,Bitmap value){return value.getByteCount();}};
    private int screen;
    private String selectedMatch="", formationMatch="";
    private int bestSystem;
    private byte[] pendingExport;
    private java.util.function.Consumer<String> photoResult;
    private static final int IMPORT=10, EXPORT=11, PHOTO=12;
    private static final int INK=0xff293e58, MUTED=0xff596b82, BLUE=0xff395a82, RED=0xffb73350;
    private static final String[] MODULES={"Tableau de bord","Effectif joueurs","Clubs et équipes","Rencontres","Faits de match","Classement","Statistiques","Équipe type","Formation","Paramètres et sauvegardes"};
    private static final String[] POSITIONS={"G","DG","DC","DD","MDC","MC","MOC","MG","MD","AG","AD","AT","BU"};
    private static final String[] SYSTEMS=TacticalLayout.SYSTEMS;
    private static final String[][] ROLES=TacticalLayout.ROLES;
    interface Action { void run() throws Exception; }
    private void run(Action action){try{action.run();}catch(Exception e){new AlertDialog.Builder(this).setTitle("Action impossible").setMessage(e.getMessage()==null?e.toString():e.getMessage()).setPositiveButton("OK",null).show();}}
    @Override public void onCreate(Bundle saved){super.onCreate(saved);try{db=new Store(this);if(saved!=null){screen=saved.getInt("screen");selectedMatch=saved.getString("match","");formationMatch=saved.getString("formation","");playerId=saved.getString("player","");livePlayerId=saved.getString("livePlayer","");rosterQuery=saved.getString("query","");profileTab=saved.getInt("profileTab",0);calendarFilter=saved.getInt("calendarFilter",1);rosterFilter=saved.getInt("rosterFilter",0);}render();}catch(Exception e){TextView error=new TextView(this);error.setPadding(24,60,24,24);error.setText(getString(R.string.storage_error,String.valueOf(e.getMessage())));setContentView(error);}}
    @Override public void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putInt("screen",screen);out.putString("match",selectedMatch);out.putString("formation",formationMatch);out.putString("player",playerId);out.putString("livePlayer",livePlayerId);out.putString("query",rosterQuery);out.putInt("profileTab",profileTab);out.putInt("calendarFilter",calendarFilter);out.putInt("rosterFilter",rosterFilter);}
    private int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    private GradientDrawable background(int color,int border){
        GradientDrawable b=new GradientDrawable(); b.setColor(color); b.setCornerRadius(dp(14));
        if(border!=0)b.setStroke(dp(1),border); return b;
    }
    private LinearLayout column(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);return l;}
    private LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
    private TextView text(String value,int size,int color){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(color);
        t.setFontFeatureSettings("tnum");t.setPadding(0,dp(3),0,dp(3));return t;
    }
    private TextView strong(String value,int size,int color){TextView t=text(value,size,color);t.setTypeface(null,Typeface.BOLD);return t;}
    private void gap(LinearLayout parent,int height){View v=new View(this);parent.addView(v,new LinearLayout.LayoutParams(1,dp(height)));}
    private ImageView icon(String name,int color,int size){
        ImageView v=new ImageView(this);v.setImageDrawable(new AppIcon(name,color));
        v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        v.setLayoutParams(new LinearLayout.LayoutParams(dp(size),dp(size)));return v;
    }
    private void tap(View view,Action action){
        android.graphics.drawable.Drawable content=view.getBackground();
        view.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22446699),content,null));
        view.setClickable(true);view.setFocusable(true);view.setOnClickListener(v->run(action));
    }
    private String actionIcon(String label){
        if(label.equals("Équipe"))return "users";if(label.equals("Saison"))return "calendar";
        if(label.contains("sauvegarde")||label.contains("Exporter"))return "download";
        if(label.contains("Importer"))return "upload";
        if(label.contains("joueur")||label.contains("effectif"))return "users";
        if(label.contains("Modifier"))return "pencil";
        if(label.contains("match")||label.contains("rencontre"))return "calendar";
        if(label.contains("composition"))return "pitch";return "plus";
    }
    private Button button(String label,Action action){
        Button b=new Button(this);b.setText(label.replaceFirst("^[＋+]\\s*",""));b.setTextSize(15);
        b.setAllCaps(false);b.setTypeface(null,Typeface.BOLD);b.setMinHeight(dp(56));b.setMinimumHeight(dp(56));
        b.setPadding(dp(12),dp(8),dp(12),dp(8));b.setTextColor(BLUE);
        b.setBackground(background(0xfff5f8fc,0xffdce4ef));
        AppIcon glyph=new AppIcon(actionIcon(label),BLUE);glyph.setBounds(0,0,dp(20),dp(20));
        b.setCompoundDrawablesRelative(glyph,null,null,null);b.setCompoundDrawablePadding(dp(8));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(6);b.setLayoutParams(lp);
        tap(b,action);return b;
    }
    private Button primary(String label,String glyph,Action action){
        Button b=button(label,action);b.setTextColor(Color.WHITE);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22ffffff),background(0xff25894f,0),null));
        AppIcon image=new AppIcon(glyph,Color.WHITE);image.setBounds(0,0,dp(22),dp(22));
        b.setCompoundDrawablesRelative(image,null,null,null);return b;
    }
    private View iconButton(String glyph,String description,Action action){
        FrameLayout box=new FrameLayout(this);box.setMinimumWidth(dp(48));box.setMinimumHeight(dp(48));
        box.setBackground(background(Color.WHITE,0xffdfe6ef));box.setContentDescription(description);
        ImageView image=icon(glyph,BLUE,24);FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(24),dp(24),Gravity.CENTER);
        box.addView(image,lp);tap(box,action);return box;
    }
    private LinearLayout card(LinearLayout parent){
        LinearLayout c=column();c.setPadding(dp(12),dp(12),dp(12),dp(12));
        c.setBackground(background(Color.WHITE,0xffdfe6ef));c.setElevation(dp(1));c.setClipToOutline(true);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.bottomMargin=dp(12);parent.addView(c,lp);return c;
    }
    private LinearLayout section(String title){LinearLayout c=card(body);c.addView(strong(title,18,INK));gap(c,6);return c;}
    private void empty(LinearLayout target,String message){gap(target,6);target.addView(text(message,14,MUTED));}
    private void navigate(int page){if(page==3&&screen!=3)calendarFilter=1;screen=page;playerId="";render();}
    private Spinner choice(List<String> labels,int selected,java.util.function.IntConsumer listener){
        Spinner s=new Spinner(this,Spinner.MODE_DROPDOWN);
        ArrayAdapter<String> adapter=new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,labels){
            @Override public View getView(int pos,View recycled,ViewGroup parent){
                TextView v=(TextView)super.getView(pos,recycled,parent);v.setTextSize(14);v.setTextColor(INK);
                v.setSingleLine(true);v.setEllipsize(TextUtils.TruncateAt.END);v.setGravity(Gravity.CENTER_VERTICAL);v.setPadding(dp(12),0,dp(28),0);return v;
            }
            @Override public View getDropDownView(int pos,View recycled,ViewGroup parent){
                TextView v=(TextView)super.getDropDownView(pos,recycled,parent);v.setMinHeight(dp(48));v.setTextSize(15);v.setTextColor(INK);return v;
            }
        };
        s.setAdapter(adapter);s.setSelection(Math.max(0,selected),false);s.setMinimumHeight(dp(48));s.setBackground(background(Color.WHITE,0xffdce4ef));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(48));lp.topMargin=dp(4);lp.bottomMargin=dp(8);s.setLayoutParams(lp);
        s.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            int previous=Math.max(0,selected);public void onNothingSelected(AdapterView<?> a){}
            public void onItemSelected(AdapterView<?> a,View v,int pos,long id){if(pos!=previous){previous=pos;listener.accept(pos);}}
        });return s;
    }
    private void heading(String title,String subtitle){
        body.addView(strong(title,26,INK));if(!subtitle.isEmpty())body.addView(text(subtitle,14,MUTED));gap(body,12);
    }
    private void header(){
        LinearLayout bar=row();bar.setPadding(dp(16),dp(8),dp(16),dp(8));bar.setBackgroundColor(Color.WHITE);
        ImageView brand=icon("shield",0xff8e2444,32);bar.addView(brand);
        TextView word=strong("SR1 FOOT",20,INK);LinearLayout.LayoutParams wordLp=new LinearLayout.LayoutParams(0,-2,1);wordLp.leftMargin=dp(10);bar.addView(word,wordLp);
        TextView local=text("Local",12,BLUE);local.setPadding(dp(10),dp(6),dp(10),dp(6));local.setBackground(background(0xffedf3fa,0));bar.addView(local);
        LinearLayout.LayoutParams gear=new LinearLayout.LayoutParams(dp(48),dp(48));gear.leftMargin=dp(10);bar.addView(iconButton("settings","Paramètres et sauvegardes",()->navigate(9)),gear);
        root.addView(bar,new LinearLayout.LayoutParams(-1,dp(64)));
    }
    private void bottomNavigation(){
        LinearLayout bar=column();bar.setPadding(dp(16),dp(6),dp(16),dp(8));bar.setBackgroundColor(Color.WHITE);
        if(screen==0){TextView local=text("SR1 FOOT · Toutes vos données restent locales",12,MUTED);local.setGravity(Gravity.CENTER);bar.addView(local);}
        else {Button home=button("Retour à l’accueil",()->navigate(0));AppIcon glyph=new AppIcon("home",BLUE);glyph.setBounds(0,0,dp(22),dp(22));home.setCompoundDrawablesRelative(glyph,null,null,null);bar.addView(home);}
        root.addView(bar,new LinearLayout.LayoutParams(-1,-2));
    }
    private void stickyAction(Button action){
        LinearLayout bar=column();bar.setPadding(dp(16),dp(4),dp(16),dp(8));bar.setBackgroundColor(0xfff5f8fc);
        bar.addView(action);root.addView(bar,root.getChildCount()-1,new LinearLayout.LayoutParams(-1,-2));
    }
    private void render(){
        clockHandler.removeCallbacks(clockTick);clockText=null;
        if(screen==4)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root=column();root.setBackgroundColor(0xfff5f8fc);
        root.setOnApplyWindowInsetsListener((v,insets)->{root.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        header();ScrollView scroll=new ScrollView(this);bodyScroll=scroll;scroll.setFillViewport(true);scroll.setClipToPadding(false);
        body=column();body.setPadding(dp(16),dp(12),dp(16),dp(16));scroll.addView(body);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));bottomNavigation();setContentView(root);
        if(screen==1&&!playerId.isEmpty()){playerDetails();return;}
        heading(screen==0?"Accueil":screen<10?MODULES[screen]:"Bilan de l’équipe",screen==0?"Votre club, à portée de main.":teamName());
        switch(screen){case 0:home();break;case 1:players(false);break;case 2:clubs();break;case 3:matches();break;case 4:facts();break;case 5:standings();break;case 6:statistics(false);break;case 7:statistics(true);break;case 8:formation();break;case 9:settings();break;case 11:dashboard();break;default:home();}
    }
    private void refreshKeepingScroll(){
        int y=bodyScroll==null?0:bodyScroll.getScrollY();render();if(bodyScroll!=null)bodyScroll.post(()->bodyScroll.scrollTo(0,y));
    }
    private void announce(String message){
        if(feedback!=null)feedback.cancel();feedback=Toast.makeText(this,message,Toast.LENGTH_SHORT);feedback.show();
    }
    private void home(){
        LinearLayout context=card(body),identity=row();identity.addView(crest(db.ownClub()));TextView name=strong(teamName(),18,INK);name.setPadding(dp(10),0,0,0);identity.addView(name,new LinearLayout.LayoutParams(0,-2,1));context.addView(identity);
        LinearLayout actions=row();Button team=button("Équipe",this::chooseContext),season=button("Saison",this::seasonDialog);actions.addView(team,new LinearLayout.LayoutParams(0,-2,1));LinearLayout.LayoutParams slp=new LinearLayout.LayoutParams(0,-2,1);slp.leftMargin=dp(8);actions.addView(season,slp);context.addView(actions);
        GridLayout grid=new GridLayout(this);grid.setColumnCount(2);body.addView(grid,new LinearLayout.LayoutParams(-1,-2));
        String[] labels={"Effectif","Clubs et équipes","Rencontres","Faits de match","Classement","Statistiques","Équipe type","Formation","Sauvegardes","Bilan de saison"};
        String[] glyphs={"users","club","calendar","live","trophy","stats","shirt","pitch","download","ball"};int[] pages={1,2,3,4,5,6,7,8,9,11};
        int[] colors={0xff2368bd,0xff8653b5,0xff167da3,0xffc33b4d,0xffa57513,0xff397561,0xff5655aa,0xff1d845a,0xff64748b,0xff9a3757};
        for(int i=0;i<pages.length;i++){
            final int page=pages[i];LinearLayout tile=column();tile.setGravity(Gravity.CENTER);tile.setMinimumHeight(dp(116));tile.setPadding(dp(8),dp(10),dp(8),dp(10));tile.setBackground(background(Color.WHITE,0xffd5e0ed));tile.setElevation(dp(1));
            FrameLayout bubble=new FrameLayout(this);bubble.setBackground(background((colors[i]&0x00ffffff)|0x18000000,0));ImageView glyph=icon(glyphs[i],colors[i],30);bubble.addView(glyph,new FrameLayout.LayoutParams(dp(30),dp(30),Gravity.CENTER));tile.addView(bubble,new LinearLayout.LayoutParams(dp(48),dp(48)));
            TextView label=strong(labels[i],16,INK);label.setGravity(Gravity.CENTER);label.setMaxLines(2);label.setMinHeight(dp(44));tile.addView(label,new LinearLayout.LayoutParams(-1,-2));
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=0;lp.height=GridLayout.LayoutParams.WRAP_CONTENT;lp.setGravity(Gravity.FILL);lp.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);lp.setMargins(dp(4),dp(4),dp(4),dp(4));grid.addView(tile,lp);tile.setContentDescription(labels[i]);tap(tile,()->navigate(page));
        }
    }
    private void chooseContext(){
        Form f=new Form();f.group("Équipe active","users");f.records("team","Équipe",db.all("teams"),db.teamId(),false);
        f.show("Changer d’équipe",()->{require(!f.get("team").isEmpty(),"Créez d’abord une équipe.");db.setting("activeTeamId",f.get("team"));selectedMatch="";formationMatch="";rosterQuery="";});
    }
    private void moreModules(){
        String[] glyphs={"club","trophy","stats","users","pitch","settings"};int[] pages={2,5,6,7,8,9};
        LinearLayout c=card(body);for(int i=0;i<pages.length;i++){final int page=pages[i];actionRow(c,glyphs[i],MODULES[page],"",()->navigate(page));}
    }
    private void actionRow(LinearLayout parent,String glyph,String title,String subtitle,Action action){
        LinearLayout item=row();item.setMinimumHeight(dp(60));item.setPadding(dp(4),dp(6),dp(4),dp(6));
        item.addView(icon(glyph,BLUE,24));LinearLayout copy=column();copy.setPadding(dp(12),0,dp(8),0);
        copy.addView(strong(title,15,INK));if(!subtitle.isEmpty())copy.addView(text(subtitle,12,MUTED));
        item.addView(copy,new LinearLayout.LayoutParams(0,-2,1));item.addView(icon("arrow",MUTED,18));tap(item,action);parent.addView(item,new LinearLayout.LayoutParams(-1,-2));
    }
    @Override public void onBackPressed(){if(!playerId.isEmpty()){playerId="";render();}else if(screen!=0)navigate(0);else super.onBackPressed();}
    private String teamName(){JSONObject t=db.find("teams",db.teamId());return t==null?"Aucune équipe":t.optString("name");}
    private String matchName(JSONObject m){return db.clubName(m.optString("homeClubId"))+" — "+db.clubName(m.optString("awayClubId"));}
    private String score(JSONObject m){if(m.optBoolean("liveStarted")&&!"played".equals(m.optString("status"))){int[] score=db.liveScore(m);return score[0]+" – "+score[1];}return m.has("homeScore")&&!m.isNull("homeScore")&&m.has("awayScore")&&!m.isNull("awayScore")?m.optInt("homeScore")+" – "+m.optInt("awayScore"):"À venir";}
    private void tiles(LinearLayout parent,String[] labels,String[] values,String[] glyphs){
        LinearLayout row=row();parent.addView(row,new LinearLayout.LayoutParams(-1,-2));
        for(int i=0;i<labels.length;i++){
            LinearLayout tile=column();tile.setGravity(Gravity.CENTER);tile.setPadding(dp(6),dp(10),dp(6),dp(10));
            tile.setBackground(background(0xfff0f5fb,0xffdfe6ef));tile.addView(icon(glyphs[i],BLUE,24));
            tile.addView(strong(values[i],22,INK));TextView label=text(labels[i],12,MUTED);label.setGravity(Gravity.CENTER);tile.addView(label);
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(6);row.addView(tile,lp);
        }gap(parent,8);
    }
    private Bitmap bitmap(String path){
        if(path.isEmpty())return null;Bitmap cached=photos.get(path);if(cached!=null)return cached;
        try{
            String encoded=db.imageData(path);if(encoded.isEmpty())return null;byte[] bytes=Base64.decode(encoded,Base64.DEFAULT);
            BitmapFactory.Options options=new BitmapFactory.Options();options.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
            options.inSampleSize=1;while(options.outWidth/options.inSampleSize>512||options.outHeight/options.inSampleSize>512)options.inSampleSize*=2;
            options.inJustDecodeBounds=false;Bitmap result=BitmapFactory.decodeByteArray(bytes,0,bytes.length,options);
            if(result!=null)photos.put(path,result);return result;
        }catch(Exception e){return null;}
    }
    private FrameLayout portrait(JSONObject p,int height){
        FrameLayout frame=height>0?new FrameLayout(this):new FrameLayout(this){
            @Override protected void onMeasure(int widthSpec,int heightSpec){
                int width=MeasureSpec.getSize(widthSpec);
                super.onMeasure(MeasureSpec.makeMeasureSpec(width,MeasureSpec.EXACTLY),MeasureSpec.makeMeasureSpec(Math.round(width*4f/3f),MeasureSpec.EXACTLY));
            }
        };frame.setBackground(background(0xffedf2f8,0));frame.setClipToOutline(true);
        Bitmap photo=bitmap(p==null?"":p.optString("photo"));ImageView image=new ImageView(this);
        image.setScaleType(ImageView.ScaleType.FIT_CENTER);
        if(photo!=null){image.setImageBitmap(photo);}
        else {image.setImageDrawable(new AppIcon("users",0xff8ca0b8));image.setPadding(dp(24),dp(20),dp(24),dp(20));}
        image.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);frame.addView(image,new FrameLayout.LayoutParams(-1,-1));
        if(p!=null&&db.injured(p)){
            FrameLayout badge=new FrameLayout(this);badge.setBackground(background(RED,Color.WHITE));badge.setContentDescription("Blessé actuellement");
            ImageView cross=icon("plus",Color.WHITE,24);badge.addView(cross,new FrameLayout.LayoutParams(dp(24),dp(24),Gravity.CENTER));
            FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(32),dp(32),Gravity.TOP|Gravity.END);lp.setMargins(dp(4),dp(4),dp(4),dp(4));frame.addView(badge,lp);
        }frame.setLayoutParams(new LinearLayout.LayoutParams(-1,height>0?dp(height):LinearLayout.LayoutParams.WRAP_CONTENT));return frame;
    }
    private View crest(String clubId){
        JSONObject club=db.find("clubs",clubId);Bitmap logo=bitmap(club==null?"":club.optString("logo"));ImageView image=icon("shield",0xff8e2444,36);
        if(logo!=null){image.setImageBitmap(logo);image.setScaleType(ImageView.ScaleType.FIT_CENTER);}return image;
    }
    private void dashboard(){
        LinearLayout controls=row();body.addView(controls,new LinearLayout.LayoutParams(-1,-2));
        LinearLayout teamBox=column(),seasonBox=column();teamBox.addView(text("Équipe",12,MUTED));seasonBox.addView(text("Saison",12,MUTED));
        List<JSONObject> teams=db.all("teams");List<String> names=new ArrayList<>();int active=0;
        for(int i=0;i<teams.size();i++){names.add(teams.get(i).optString("name"));if(teams.get(i).optString("id").equals(db.teamId()))active=i;}
        if(names.isEmpty())names.add("Créer une équipe");
        teamBox.addView(choice(names,active,i->run(()->{if(!teams.isEmpty()){db.setting("activeTeamId",teams.get(i).optString("id"));selectedMatch="";formationMatch="";rosterQuery="";render();}})));
        List<JSONObject> seasons=new ArrayList<>();List<String> seasonLabels=new ArrayList<>();seasonLabels.add("Saison initiale");int current=0;
        for(JSONObject s:db.all("seasons"))if(db.teamId().equals(s.optString("teamId"))){seasons.add(s);seasonLabels.add(s.optString("name"));if(db.seasonId().equals(s.optString("id")))current=seasons.size();}
        seasonBox.addView(choice(seasonLabels,current,i->run(()->{JSONObject map=db.settings().optJSONObject("activeSeasons");map=map==null?new JSONObject():Store.cloneObject(map);Store.put(map,db.teamId(),i==0?"":seasons.get(i-1).optString("id"));db.setting("activeSeasons",map);selectedMatch="";formationMatch="";render();})));
        controls.addView(teamBox,new LinearLayout.LayoutParams(0,-2,1));LinearLayout.LayoutParams slp=new LinearLayout.LayoutParams(0,-2,1);slp.leftMargin=dp(8);controls.addView(seasonBox,slp);
        List<JSONObject> matches=db.teamRecords("matches");matches.sort(Comparator.comparing(o->o.optString("date")));
        int wins=0,draws=0,losses=0,goals=0,conceded=0;
        for(JSONObject m:matches)if("played".equals(m.optString("status"))&&m.has("homeScore")&&m.has("awayScore")){
            boolean home=db.ownClub().equals(m.optString("homeClubId"));int a=m.optInt(home?"homeScore":"awayScore"),b=m.optInt(home?"awayScore":"homeScore");
            goals+=a;conceded+=b;if(a>b)wins++;else if(a==b)draws++;else losses++;
        }
        tiles(body,new String[]{"Joueurs","Matchs","Victoires"},new String[]{""+db.roster().size(),""+matches.size(),""+wins},new String[]{"users","calendar","trophy"});
        LinearLayout next=section("Prochain match");JSONObject featured=null;
        for(JSONObject m:matches)if(!"played".equals(m.optString("status"))&&m.optString("date","9999").compareTo(LocalDate.now().toString())>=0){featured=m;break;}
        if(featured==null){empty(next,"Aucune rencontre à venir");next.addView(button("Nouvelle rencontre",()->matchForm(null)));}
        else{
            final JSONObject m=featured;next.addView(text(m.optString("date")+" · "+m.optString("time"),13,MUTED));
            matchTeams(next,m);if(!m.optString("venue").isEmpty())next.addView(text(m.optString("venue"),13,MUTED));
            next.addView(primary("Préparer le match","pitch",()->{formationMatch=m.optString("id");navigate(8);}));
        }
        LinearLayout summary=section("Bilan de la saison");
        tiles(summary,new String[]{"Victoires","Nuls","Défaites"},new String[]{""+wins,""+draws,""+losses},new String[]{"trophy","ball","shield"});
        summary.addView(text(goals+" buts marqués · "+conceded+" encaissés",13,MUTED));
        LinearLayout roster=section("Mon effectif");List<JSONObject> all=db.roster();
        if(all.isEmpty()){empty(roster,"Ajoutez vos joueurs pour préparer vos matchs.");roster.addView(primary("Ajouter un joueur","plus",()->playerForm(null)));}
        else {playerGrid(roster,all.subList(0,Math.min(3,all.size())),false);roster.addView(button("Voir les "+all.size()+" joueurs",()->navigate(1)));}
    }
    private void matchTeams(LinearLayout parent,JSONObject match){
        LinearLayout line=row();line.setPadding(0,dp(8),0,dp(8));parent.addView(line,new LinearLayout.LayoutParams(-1,-2));
        for(int i=0;i<2;i++){
            if(i==1){TextView result=strong(score(match).equals("À venir")?"VS":score(match),19,BLUE);result.setPadding(dp(8),0,dp(8),0);line.addView(result);}
            LinearLayout team=column();team.setGravity(Gravity.CENTER);String id=match.optString(i==0?"homeClubId":"awayClubId");
            team.addView(crest(id));TextView name=strong(db.clubName(id),13,INK);name.setGravity(Gravity.CENTER);name.setMaxLines(2);name.setEllipsize(TextUtils.TruncateAt.END);team.addView(name);
            line.addView(team,new LinearLayout.LayoutParams(0,-2,1));
        }
    }
    private final class Form {
        final LinearLayout box=column();
        final Map<String,EditText> fields=new LinkedHashMap<>();
        final Map<String,Spinner> picks=new LinkedHashMap<>();
        final Map<String,List<String>> values=new HashMap<>();
        String image="";
        AlertDialog dialog;
        void dismiss(){if(dialog!=null)dialog.dismiss();}
        void group(String title,String glyph){LinearLayout heading=row();heading.setPadding(0,dp(12),0,dp(6));heading.addView(icon(glyph,BLUE,24));TextView label=strong(title,16,INK);label.setPadding(dp(10),0,0,0);heading.addView(label);box.addView(heading);}
        Form(){box.setPadding(dp(20),dp(8),dp(20),dp(16));}
        EditText field(String key,String label,String value,boolean numeric){
            TextView caption=strong(label,13,MUTED);box.addView(caption);EditText e=new EditText(MainActivity.this);e.setSingleLine(true);e.setText(value);e.setTextSize(15);e.setTextColor(INK);e.setHintTextColor(MUTED);e.setId(View.generateViewId());caption.setLabelFor(e.getId());e.setHint("À renseigner");
            e.setPadding(dp(12),0,dp(12),0);e.setBackground(background(Color.WHITE,0xffdce4ef));
            e.setInputType(numeric?InputType.TYPE_CLASS_NUMBER:InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
            e.setImeOptions(android.view.inputmethod.EditorInfo.IME_ACTION_NEXT);
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(48));lp.topMargin=dp(4);lp.bottomMargin=dp(12);box.addView(e,lp);fields.put(key,e);
            if(key.equals("date")||key.equals("birthDate")||key.equals("since")){
                e.setFocusable(false);e.setOnClickListener(v->{LocalDate date;try{date=LocalDate.parse(e.getText().toString());}catch(Exception ignored){date=LocalDate.now();}
                    new DatePickerDialog(MainActivity.this,(picker,y,m,d)->e.setText(LocalDate.of(y,m+1,d).toString()),date.getYear(),date.getMonthValue()-1,date.getDayOfMonth()).show();});
            }
            if(key.equals("time")){
                e.setFocusable(false);e.setOnClickListener(v->{LocalTime time;try{time=LocalTime.parse(e.getText().toString());}catch(Exception ignored){time=LocalTime.of(20,0);}
                    new TimePickerDialog(MainActivity.this,(picker,h,m)->e.setText(String.format(Locale.ROOT,"%02d:%02d",h,m)),time.getHour(),time.getMinute(),true).show();});
            }return e;
        }
        void pair(String a,String aLabel,String aValue,boolean aNumber,String b,String bLabel,String bValue,boolean bNumber){
            field(a,aLabel,aValue,aNumber);field(b,bLabel,bValue,bNumber);
            View bControl=box.getChildAt(box.getChildCount()-1),bCaption=box.getChildAt(box.getChildCount()-2);
            View aControl=box.getChildAt(box.getChildCount()-3),aCaption=box.getChildAt(box.getChildCount()-4);
            box.removeView(aCaption);box.removeView(aControl);box.removeView(bCaption);box.removeView(bControl);
            LinearLayout line=row(),left=column(),right=column();line.setGravity(Gravity.TOP);
            left.addView(aCaption);left.addView(aControl);right.addView(bCaption);right.addView(bControl);
            line.addView(left,new LinearLayout.LayoutParams(0,-2,1));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.leftMargin=dp(10);line.addView(right,lp);box.addView(line,new LinearLayout.LayoutParams(-1,-2));
        }
        void note(String key,String label,String value){
            EditText input=field(key,label,value,false);input.setSingleLine(false);input.setMinLines(3);input.setMaxLines(6);input.setGravity(Gravity.TOP);input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES|InputType.TYPE_TEXT_FLAG_MULTI_LINE);input.setPadding(dp(12),dp(10),dp(12),dp(10));input.getLayoutParams().height=dp(100);
        }
        void photo(String label,String current,boolean playerPhoto){
            image=current;FrameLayout preview=new FrameLayout(MainActivity.this);preview.setBackground(background(0xffedf2f8,0));preview.setClipToOutline(true);
            ImageView photo=new ImageView(MainActivity.this);photo.setScaleType(ImageView.ScaleType.FIT_CENTER);Bitmap value=bitmap(image);if(value==null)photo.setImageDrawable(new AppIcon(playerPhoto?"users":"shield",BLUE));else photo.setImageBitmap(value);
            preview.addView(photo,new FrameLayout.LayoutParams(-1,-1));LinearLayout line=row();line.addView(preview,new LinearLayout.LayoutParams(dp(playerPhoto?78:84),dp(playerPhoto?104:84)));
            Button choose=button(label,()->{photoResult=path->{image=path;Bitmap selected=bitmap(path);if(selected!=null)photo.setImageBitmap(selected);};Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);intent.setType("image/*");intent.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(intent,PHOTO);});
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.leftMargin=dp(12);line.addView(choose,lp);box.addView(line);
        }
        void pick(String key,String title,List<String> labels,List<String> ids,String selected){
            TextView caption=strong(title,13,MUTED);box.addView(caption);Spinner s=choice(labels,Math.max(0,ids.indexOf(selected)),i->{});s.setId(View.generateViewId());caption.setLabelFor(s.getId());box.addView(s);picks.put(key,s);values.put(key,ids);
        }
        void pick(String key,String title,String[] options,String selected){pick(key,title,Arrays.asList(options),Arrays.asList(options),selected);}
        String get(String key){return fields.containsKey(key)?fields.get(key).getText().toString().trim():values.get(key).get(picks.get(key).getSelectedItemPosition());}
        void records(String key,String title,List<JSONObject> records,String selected,boolean optional){
            List<String> names=new ArrayList<>(),ids=new ArrayList<>();if(optional){names.add("À définir");ids.add("");}
            for(JSONObject o:records){names.add(o.has("firstName")||o.has("lastName")||o.has("nickname")?Store.name(o):o.optString("name",o.optString("title",o.optString("date"))));ids.add(o.optString("id"));}
            if(ids.isEmpty()){names.add("Aucun élément");ids.add("");}pick(key,title,names,ids,selected);
        }
        void show(String title,Action save){
            ScrollView scroll=new ScrollView(MainActivity.this);scroll.addView(box);
            dialog=new AlertDialog.Builder(MainActivity.this).setTitle(title).setView(scroll).setNegativeButton("Annuler",null).setPositiveButton("Enregistrer",null).create();
            dialog.setOnShowListener(v->{
                Button confirm=dialog.getButton(-1);confirm.setTextColor(0xff25894f);confirm.setMinHeight(dp(48));confirm.setTextSize(15);
                confirm.setOnClickListener(w->run(()->{save.run();dialog.dismiss();render();}));
                dialog.getButton(-2).setMinHeight(dp(48));dialog.getButton(-2).setTextColor(MUTED);
                if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0));dialog.getWindow().setLayout(Math.min(getResources().getDisplayMetrics().widthPixels-dp(24),dp(600)),ViewGroup.LayoutParams.WRAP_CONTENT);}
            });dialog.show();
        }
    }
    private void require(boolean valid,String message)throws Exception{if(!valid)throw new IOException(message);}
    private int number(String value)throws Exception{try{int n=Integer.parseInt(value);require(n>=0,"Le nombre ne peut pas être négatif");return n;}catch(NumberFormatException e){throw new IOException("Nombre invalide : "+value);}}
    private void players(boolean ignored){
        EditText search=new EditText(this);search.setSingleLine(true);search.setTextSize(15);search.setHint("Rechercher un joueur");
        search.setPadding(dp(12),0,dp(12),0);search.setBackground(background(Color.WHITE,0xffdce4ef));search.setText(rosterQuery);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(48));lp.bottomMargin=dp(8);body.addView(search,lp);
        List<JSONObject> roster=db.roster();int injured=0;for(JSONObject p:roster)if(db.injured(p))injured++;
        LinearLayout filters=row();body.addView(filters);String[] labels={"Tous "+roster.size(),"Disponibles "+(roster.size()-injured),"Blessés "+injured};
        for(int i=0;i<labels.length;i++){final int filter=i;TextView chip=text(labels[i],12,rosterFilter==i?BLUE:MUTED);chip.setGravity(Gravity.CENTER);chip.setMinHeight(dp(48));chip.setBackground(background(rosterFilter==i?0xffdcecff:Color.WHITE,0xffdfe6ef));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)cp.leftMargin=dp(6);filters.addView(chip,cp);tap(chip,()->{rosterFilter=filter;render();});}
        gap(body,10);rosterGrid=new GridLayout(this);body.addView(rosterGrid,new LinearLayout.LayoutParams(-1,-2));fillRoster();
        search.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int start,int count,int after){}public void onTextChanged(CharSequence s,int start,int before,int count){rosterQuery=s.toString();fillRoster();}public void afterTextChanged(Editable e){}});
        stickyAction(primary("Ajouter un joueur","plus",()->playerForm(null)));
    }
    private void fillRoster(){
        if(rosterGrid==null)return;List<JSONObject> visible=new ArrayList<>();
        for(JSONObject p:db.roster()){
            boolean injury=db.injured(p);if(rosterFilter==1&&injury||rosterFilter==2&&!injury)continue;
            String name=Store.name(p).toLowerCase(Locale.ROOT);if(!name.contains(rosterQuery.trim().toLowerCase(Locale.ROOT)))continue;visible.add(p);
        }rosterGrid.removeAllViews();populateGrid(rosterGrid,visible);
        if(visible.isEmpty()){TextView empty=text("Aucun joueur ne correspond à la recherche.",14,MUTED);GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.columnSpec=GridLayout.spec(0,rosterGrid.getColumnCount());rosterGrid.addView(empty,lp);}
    }
    private void playerGrid(LinearLayout parent,List<JSONObject> players,boolean ignored){
        GridLayout grid=new GridLayout(this);parent.addView(grid,new LinearLayout.LayoutParams(-1,-2));populateGrid(grid,players);
    }
    private String positionCode(JSONObject p){String code=p==null?"":p.optString("position");return code.equals("Gardien")?"G":code.equals("Défenseur")?"DC":code.equals("Milieu")?"MC":code.equals("Attaquant")?"BU":code;}
    private int roleColor(String role){String group=positionCategory(role);return group.equals("G")?0xff15754f:group.equals("D")?0xff2269a8:group.equals("M")?0xff8a54b7:0xff98600f;}
    private View positionBadge(JSONObject p){
        String role=positionCode(p);int color=roleColor(role);LinearLayout badge=row();badge.setGravity(Gravity.CENTER);badge.setPadding(dp(4),0,dp(4),0);
        badge.addView(icon(role.equals("G")?"glove":positionCategory(role).equals("D")?"shield":positionCategory(role).equals("M")?"midfield":"bolt",color,16));
        TextView label=strong(" "+role,12,color);badge.addView(label);return badge;
    }
    private void populateGrid(GridLayout grid,List<JSONObject> players){
        int columns=Math.max(2,Math.min(6,(getResources().getConfiguration().screenWidthDp-32)/108));grid.setColumnCount(columns);
        for(JSONObject p:players){
            boolean injured=db.injured(p);LinearLayout card=column();card.setPadding(dp(5),dp(5),dp(5),dp(5));card.setGravity(Gravity.TOP|Gravity.CENTER_HORIZONTAL);
            card.setBackground(background(injured?0xfffff7f9:Color.WHITE,injured?0xffefc6d0:0xffdfe6ef));card.setClipToOutline(true);
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=0;lp.height=GridLayout.LayoutParams.WRAP_CONTENT;lp.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);lp.setMargins(dp(3),dp(3),dp(3),dp(3));grid.addView(card,lp);
            card.addView(portrait(p,0));TextView name=strong(Store.name(p),14,injured?RED:INK);name.setGravity(Gravity.CENTER);name.setSingleLine(true);name.setEllipsize(TextUtils.TruncateAt.END);card.addView(name,new LinearLayout.LayoutParams(-1,dp(24)));
            card.addView(positionBadge(p),new LinearLayout.LayoutParams(-1,dp(23)));
            TextView state=text(injured?"Blessé":"",11,RED);state.setGravity(Gravity.CENTER);card.addView(state,new LinearLayout.LayoutParams(-1,dp(19)));
            card.setContentDescription(Store.name(p)+", "+p.optString("position")+(injured?", blessé":""));
            tap(card,()->{playerId=p.optString("id");screen=1;profileTab=0;render();});
        }
    }
    private void playerDetails(){
        JSONObject p=db.find("players",playerId);if(p==null){playerId="";players(false);return;}
        LinearLayout back=row();back.addView(iconButton("back","Retour à l’effectif",()->{playerId="";render();}),new LinearLayout.LayoutParams(dp(48),dp(48)));
        TextView title=strong("Fiche joueur",24,INK);LinearLayout.LayoutParams tlp=new LinearLayout.LayoutParams(-2,-2);tlp.leftMargin=dp(10);back.addView(title,tlp);body.addView(back);gap(body,12);
        LinearLayout hero=card(body),identity=row();hero.addView(identity);FrameLayout photo=portrait(p,144);identity.addView(photo,new LinearLayout.LayoutParams(dp(108),dp(144)));
        LinearLayout info=column();info.setPadding(dp(12),0,0,0);info.addView(strong(Store.name(p),24,INK));info.addView(positionBadge(p));info.addView(text(teamName(),13,MUTED));
        TextView availability=text(db.injured(p)?"Blessé actuellement":"Disponible",13,db.injured(p)?RED:0xff25894f);availability.setPadding(dp(8),dp(6),dp(8),dp(6));availability.setBackground(background(db.injured(p)?0xffffedf1:0xffeaf6ed,0));info.addView(availability);identity.addView(info,new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout tabs=row();body.addView(tabs);for(int i=0;i<2;i++){final int tab=i;TextView label=strong(i==0?"Profil":"Statistiques",14,profileTab==i?BLUE:MUTED);label.setGravity(Gravity.CENTER);label.setMinHeight(dp(48));label.setBackground(background(profileTab==i?0xffdcecff:Color.WHITE,0xffdfe6ef));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(8);tabs.addView(label,lp);tap(label,()->{profileTab=tab;render();});}gap(body,12);
        if(profileTab==0){
            LinearLayout details=section("Informations");detailPair(details,"Numéro",p.optString("number","—"),"Pied fort",p.optString("foot","—"));
            detailPair(details,"Poste principal",PcReference.POSITIONS.getOrDefault(positionCode(p),positionCode(p)),"Naissance",p.optString("birthDate","—"));JSONArray secondary=p.optJSONArray("secondaryPositions");if(secondary!=null&&secondary.length()>0){StringJoiner positions=new StringJoiner(" · ");for(int i=0;i<secondary.length();i++)positions.add(secondary.optString(i));details.addView(text("Autres postes : "+positions,14,MUTED));}
            if(!p.optString("notes").isEmpty()){gap(details,8);details.addView(text(p.optString("notes"),14,MUTED));}
        }
        Map<String,Integer> stats=db.stats(p);LinearLayout season=section("Cette saison");
        tiles(season,new String[]{"Matchs","Buts","Passes"},new String[]{""+stats.get("matches"),""+stats.get("goals"),""+stats.get("assists")},new String[]{"calendar","ball","stats"});
        if(profileTab==1){
            detailPair(season,"Victoires",""+stats.get("wins"),"Arrêts",""+stats.get("save"));detailPair(season,"Cartons jaunes",""+stats.get("yellowCard"),"Cartons rouges",""+stats.get("redCard"));
            LinearLayout indicators=section("Tous les indicateurs");boolean present=false;
            for(Map.Entry<String,String> metric:PcReference.METRICS.entrySet()){
                int value=stats.getOrDefault(metric.getKey(),0);if(value==0)continue;present=true;LinearLayout line=row();line.setMinimumHeight(dp(44));line.addView(icon(metric.getKey().equals("injuries")?"medical":metric.getKey().contains("Card")?"card":"stats",metric.getKey().equals("injuries")?RED:BLUE,20));
                TextView label=text(metric.getValue(),14,INK);label.setPadding(dp(10),0,dp(8),0);line.addView(label,new LinearLayout.LayoutParams(0,-2,1));line.addView(strong(metric.getKey().equals("secondsPlayed")?(value/3600)+" h "+String.format(Locale.ROOT,"%02d",(value%3600)/60):String.valueOf(value),16,INK));indicators.addView(line);
            }if(!present)empty(indicators,"Aucun indicateur saisi pour cette saison.");
        }
        if(db.injured(p)){LinearLayout notice=card(body);notice.setBackground(background(0xffffedf1,0xffefc6d0));notice.addView(strong("État actuel : blessé",15,RED));notice.addView(text("Les compositions des anciens matchs sont conservées.",13,RED));}
        stickyAction(primary("Modifier la fiche","pencil",()->playerForm(p)));
    }
    private void detailPair(LinearLayout parent,String firstLabel,String first,String secondLabel,String second){
        LinearLayout line=row();line.setPadding(0,dp(8),0,dp(8));parent.addView(line,new LinearLayout.LayoutParams(-1,-2));
        for(String[] pair:new String[][]{{firstLabel,first},{secondLabel,second}}){LinearLayout item=column();item.addView(text(pair[0],12,MUTED));item.addView(strong(pair[1].isEmpty()?"—":pair[1],15,INK));line.addView(item,new LinearLayout.LayoutParams(0,-2,1));}
    }
    private void playerForm(JSONObject existing){
        if(db.teamId().isEmpty()){run(()->{throw new IOException("Crée d’abord un club et une équipe.");});return;}
        JSONObject p=existing==null?Store.object("id",Store.id(),"teamId",db.teamId(),"clubId",db.ownClub(),"seasonId",db.seasonId()):Store.cloneObject(existing);Form f=new Form();
        f.group("Identité du joueur","users");f.photo("Choisir une photo",p.optString("photo"),true);
        f.pair("firstName","Prénom",p.optString("firstName"),false,"lastName","Nom",p.optString("lastName"),false);
        f.pair("nickname","Pseudo",p.optString("nickname"),false,"number","Numéro",p.optString("number"),true);
        f.field("birthDate","Date de naissance",p.optString("birthDate"),false);
        f.group("Profil sportif","shirt");List<String> roles=new ArrayList<>(),codes=new ArrayList<>();
        for(Map.Entry<String,String> role:PcReference.POSITIONS.entrySet()){codes.add(role.getKey());roles.add(role.getKey()+" · "+role.getValue());}
        f.pick("position","Poste principal",roles,codes,positionCode(p).isEmpty()?"MC":positionCode(p));
        f.pick("foot","Pied fort",new String[]{"Droit","Gauche","Ambidextre"},p.optString("foot","Droit"));
        f.box.addView(strong("Postes secondaires · facultatif",13,MUTED));GridLayout secondary=new GridLayout(this);secondary.setColumnCount(3);f.box.addView(secondary,new LinearLayout.LayoutParams(-1,-2));
        Map<String,CheckBox> secondaryChecks=new LinkedHashMap<>();JSONArray original=p.optJSONArray("secondaryPositions");
        for(String code:POSITIONS){CheckBox check=new CheckBox(this);check.setText(code);check.setTextColor(roleColor(code));check.setTextSize(14);check.setMinHeight(dp(48));if(original!=null)for(int i=0;i<original.length();i++)if(code.equals(original.optString(i)))check.setChecked(true);
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=0;lp.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);secondary.addView(check,lp);secondaryChecks.put(code,check);}
        JSONObject by=p.optJSONObject("availabilityByTeam"),current=by==null?null:by.optJSONObject(db.teamId());
        f.group("Disponibilité actuelle","medical");
        f.pick("availability","État pour "+teamName(),Arrays.asList("Disponible","Blessé","Suspendu","Indisponible"),Arrays.asList("available","injured","suspended","unavailable"),current==null?"available":current.optString("status","available"));
        f.field("since","Depuis le",current==null?"":current.optString("since"),false);f.field("availabilityNote","Précision",current==null?"":current.optString("note"),false);
        f.group("Informations complémentaires","pencil");f.note("notes","Notes",p.optString("notes"));
        f.show(existing==null?"Nouveau joueur":"Modifier le joueur",()->{
            require(!f.get("firstName").isEmpty()||!f.get("lastName").isEmpty()||!f.get("nickname").isEmpty(),"Indique au moins un nom ou un pseudo.");
            if(!f.get("number").isEmpty())require(number(f.get("number"))>=1&&number(f.get("number"))<=99,"Le numéro doit être compris entre 1 et 99.");
            for(String date:new String[]{"birthDate","since"})if(!f.get(date).isEmpty())LocalDate.parse(f.get(date));
            for(String key:new String[]{"firstName","lastName","nickname","number","birthDate","notes","position","foot"})Store.put(p,key,f.get(key));Store.put(p,"photo",f.image);
            JSONArray selected=new JSONArray();for(String code:secondaryChecks.keySet())if(secondaryChecks.get(code).isChecked()&&!code.equals(f.get("position")))selected.put(code);Store.put(p,"secondaryPositions",selected);
            JSONObject availability=p.optJSONObject("availabilityByTeam");if(availability==null)availability=new JSONObject();JSONObject value=availability.optJSONObject(db.teamId());value=value==null?new JSONObject():Store.cloneObject(value);
            Store.put(value,"status",f.get("availability"));Store.put(value,"since",f.get("since"));Store.put(value,"note",f.get("availabilityNote"));Store.put(availability,db.teamId(),value);Store.put(p,"availabilityByTeam",availability);db.save("players",p);
        });
    }
    private void clubs(){
        LinearLayout filters=row();body.addView(filters);
        String[] names={"Mes clubs","Adversaires"};for(int i=0;i<2;i++){final boolean opponents=i==1;TextView tab=strong(names[i],14,opponentMode==opponents?BLUE:MUTED);tab.setGravity(Gravity.CENTER);tab.setMinHeight(dp(48));tab.setBackground(background(opponentMode==opponents?0xffdcecff:Color.WHITE,0xffdfe6ef));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(8);filters.addView(tab,lp);tap(tab,()->{opponentMode=opponents;render();});}
        gap(body,8);body.addView(primary("Nouveau club","plus",()->clubForm(null)));body.addView(button("Ajouter une équipe",()->teamForm(null)));gap(body,12);
        boolean found=false;
        for(JSONObject club:db.all("clubs")){
            List<JSONObject> teams=new ArrayList<>();for(JSONObject team:db.all("teams"))if(club.optString("id").equals(team.optString("clubId")))teams.add(team);
            if(opponentMode&&!teams.isEmpty()||!opponentMode&&teams.isEmpty())continue;found=true;
            LinearLayout c=card(body),title=row();title.addView(crest(club.optString("id")));LinearLayout words=column();words.setPadding(dp(10),0,dp(6),0);words.addView(strong(club.optString("name"),17,INK));words.addView(text(club.optString("city")+(teams.isEmpty()?"":" · "+teams.size()+" équipe(s)"),12,MUTED));title.addView(words,new LinearLayout.LayoutParams(0,-2,1));title.addView(iconButton("pencil","Modifier le club",()->clubForm(club)),new LinearLayout.LayoutParams(dp(48),dp(48)));c.addView(title);
            for(JSONObject team:teams){boolean active=db.teamId().equals(team.optString("id"));actionRow(c,"users",team.optString("name")+(active?" · Active":""),team.optString("category")+" · "+team.optString("format"),()->teamDetails(team));}
        }if(!found){LinearLayout c=card(body);empty(c,opponentMode?"Aucun club adverse enregistré.":"Créez un club et son équipe pour commencer.");}
    }
    private void switchTeam(String id,int destination)throws Exception{
        db.setting("activeTeamId",id);selectedMatch="";formationMatch="";playerId="";rosterQuery="";screen=destination;render();
    }
    private void teamDetails(JSONObject team){
        Form details=new Form();LinearLayout info=details.box;info.addView(strong(team.optString("name"),22,INK));info.addView(text(db.clubName(team.optString("clubId")),15,MUTED));
        detailPair(info,"Catégorie",team.optString("category"),"Format",team.optString("format"));
        info.addView(primary(db.teamId().equals(team.optString("id"))?"Voir l’effectif":"Utiliser cette équipe","users",()->switchTeam(team.optString("id"),1)));
        info.addView(button("Modifier l’équipe",()->teamForm(team)));
        ScrollView scroll=new ScrollView(this);scroll.addView(info);AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Fiche équipe").setView(scroll).setNegativeButton("Fermer",null).create();dialog.show();
        // Action rows keep the team's identity explicit before changing the active context.
        ((Button)info.getChildAt(info.getChildCount()-2)).setOnClickListener(v->run(()->{dialog.dismiss();switchTeam(team.optString("id"),1);}));
        ((Button)info.getChildAt(info.getChildCount()-1)).setOnClickListener(v->{dialog.dismiss();teamForm(team);});
    }
    private void clubForm(JSONObject existing){
        JSONObject o=existing==null?Store.object("id",Store.id()):Store.cloneObject(existing);Form f=new Form();
        f.group("Identité du club","club");f.photo("Choisir le blason",o.optString("logo"),false);f.field("name","Nom du club",o.optString("name"),false);f.field("shortName","Sigle",o.optString("shortName"),false);
        f.group("Localisation","pitch");f.field("city","Ville",o.optString("city"),false);f.field("stadium","Stade",o.optString("stadium"),false);
        f.show(existing==null?"Nouveau club":"Modifier le club",()->{require(!f.get("name").isEmpty(),"Le nom du club est obligatoire");for(String key:f.fields.keySet())Store.put(o,key,f.get(key));Store.put(o,"logo",f.image);db.save("clubs",o);});
    }
    private void teamForm(JSONObject existing){
        if(db.all("clubs").isEmpty()){run(()->{throw new IOException("Crée d’abord un club.");});return;}
        JSONObject o=existing==null?Store.object("id",Store.id()):Store.cloneObject(existing);Form f=new Form();
        f.group("Identité de l’équipe","users");f.field("name","Nom de l’équipe",o.optString("name"),false);f.records("clubId","Club",db.all("clubs"),o.optString("clubId",db.ownClub()),false);
        f.group("Catégorie et format","pitch");f.field("category","Catégorie",o.optString("category"),false);
        String format=o.optString("format","11");List<String> formats=new ArrayList<>(Arrays.asList("11","8","7","5")),labels=new ArrayList<>(Arrays.asList("Football à 11","Football à 8","Football à 7","Football à 5"));
        if(!formats.contains(format)){formats.add(format);labels.add(format);}f.pick("format","Format de jeu",labels,formats,format);
        f.show(existing==null?"Nouvelle équipe":"Modifier l’équipe",()->{require(!f.get("name").isEmpty(),"Le nom de l’équipe est obligatoire");for(String key:f.fields.keySet())Store.put(o,key,f.get(key));Store.put(o,"clubId",f.get("clubId"));Store.put(o,"format",f.get("format"));db.save("teams",o);if(db.teamId().isEmpty())db.setting("activeTeamId",o.optString("id"));});
    }
    private void seasonDialog(){
        List<JSONObject> seasons=new ArrayList<>();for(JSONObject s:db.all("seasons"))if(db.teamId().equals(s.optString("teamId")))seasons.add(s);Form f=new Form();f.records("season","Saison active (À définir = saison initiale)",seasons,db.seasonId(),true);f.field("new","Ou créer une nouvelle saison","",false);
        f.show("Saison de l’équipe",()->{require(!db.teamId().isEmpty(),"Choisis une équipe");String id=f.get("season");if(!f.get("new").isEmpty()){JSONObject s=Store.object("id",Store.id(),"teamId",db.teamId(),"name",f.get("new"));db.save("seasons",s);id=s.optString("id");}JSONObject map=db.settings().optJSONObject("activeSeasons");map=map==null?new JSONObject():Store.cloneObject(map);Store.put(map,db.teamId(),id);db.setting("activeSeasons",map);selectedMatch="";formationMatch="";});
    }
    private void matches(){
        LinearLayout filters=row();String[] labels={"Tous","À venir","Joués"};body.addView(filters);
        for(int i=0;i<3;i++){final int index=i;TextView chip=strong(labels[i],14,calendarFilter==i?BLUE:MUTED);chip.setMinHeight(dp(48));chip.setGravity(Gravity.CENTER);chip.setBackground(background(calendarFilter==i?0xffdcecff:Color.WHITE,0xffdfe6ef));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(6);filters.addView(chip,lp);tap(chip,()->{calendarFilter=index;render();});}
        body.addView(primary("Nouvelle rencontre","plus",()->matchForm(null)));gap(body,12);
        List<JSONObject> list=db.teamRecords("matches");list.sort(Comparator.comparing(o->o.optString("date")));int count=0;
        for(JSONObject match:list){
            boolean played="played".equals(match.optString("status"));if(calendarFilter==1&&played||calendarFilter==2&&!played)continue;count++;
            LinearLayout c=card(body);c.addView(strong(match.optString("date")+" · "+match.optString("time"),15,INK));
            c.addView(text(match.optString("competition")+" · "+(played?"Match joué":"À venir"),12,MUTED));matchTeams(c,match);
            if(!match.optString("venue").isEmpty())c.addView(text(match.optString("venue"),13,MUTED));
            actionRow(c,"live","Faits de match","Ouvrir le suivi de la rencontre",()->{selectedMatch=match.optString("id");navigate(4);});
            actionRow(c,"pitch","Composition","Consulter les titulaires et le banc",()->{formationMatch=match.optString("id");navigate(8);});
            c.addView(button("Modifier la rencontre",()->matchForm(match)));
        }if(count==0){LinearLayout c=card(body);empty(c,"Aucune rencontre dans ce filtre.");}
    }
    private void matchForm(JSONObject existing){
        if(db.teamId().isEmpty()||db.all("clubs").size()<2){run(()->{throw new IOException("Crée une équipe et au moins deux clubs pour préparer une rencontre.");});return;}
        JSONObject m=existing==null?Store.object("id",Store.id(),"teamId",db.teamId(),"seasonId",db.seasonId()):Store.cloneObject(existing);Form f=new Form();f.group("Les deux équipes","club");f.records("homeClubId","Club domicile",db.all("clubs"),m.optString("homeClubId",db.ownClub()),false);f.records("awayClubId","Club visiteur",db.all("clubs"),m.optString("awayClubId"),false);f.group("Rendez-vous","calendar");f.field("date","Date",m.optString("date",LocalDate.now().toString()),false);f.field("time","Horaire",m.optString("time","20:00"),false);f.pick("competition","Compétition",new String[]{"Amicale","Championnat","Coupe","Tournoi"},m.optString("competition","Amicale"));f.pick("status","État",Arrays.asList("À venir","Match joué"),Arrays.asList("planned","played"),m.optString("status","planned"));f.field("venue","Lieu",m.optString("venue"),false);f.group("Résultat","ball");f.box.addView(text("Laissez les deux scores vides avant le match.",13,MUTED));f.pair("homeScore","Domicile",m.isNull("homeScore")?"":m.optString("homeScore"),true,"awayScore","Visiteur",m.isNull("awayScore")?"":m.optString("awayScore"),true);
        f.show("Rencontre",()->{require(!f.get("homeClubId").equals(f.get("awayClubId")),"Les deux clubs doivent être différents");require(f.get("homeClubId").equals(db.ownClub())||f.get("awayClubId").equals(db.ownClub()),"La rencontre doit concerner le club de l’équipe active");LocalDate.parse(f.get("date"));LocalTime.parse(f.get("time"));for(String key:new String[]{"homeClubId","awayClubId","date","time","competition","status","venue"})Store.put(m,key,f.get(key));boolean hasHome=!f.get("homeScore").isEmpty(),hasAway=!f.get("awayScore").isEmpty();require(hasHome==hasAway,"Renseigne les deux scores, ou laisse les deux vides");if(hasHome){Store.put(m,"homeScore",number(f.get("homeScore")));Store.put(m,"awayScore",number(f.get("awayScore")));}else{m.remove("homeScore");m.remove("awayScore");}if("played".equals(m.optString("status"))&&m.optBoolean("liveStarted")){JSONObject clock=Store.cloneObject(matchClock(m));Store.put(clock,"elapsedSeconds",elapsed(m));Store.put(clock,"startedAt",JSONObject.NULL);Store.put(clock,"phase","ended");Store.put(m,"liveClock",clock);}db.save("matches",m);});
    }
    private JSONObject matchPicker(LinearLayout target,boolean formation){
        List<JSONObject> list=db.teamRecords("matches");list.sort(Comparator.comparingInt((JSONObject m)->"played".equals(m.optString("status"))?1:0).thenComparing(m->m.optString("date")));
        if(list.isEmpty()){empty(target,"Créez d’abord une rencontre dans le calendrier.");return null;}
        List<String> labels=new ArrayList<>();String id=formation?formationMatch:selectedMatch;int chosen=0;
        for(int i=0;i<list.size();i++){JSONObject m=list.get(i);labels.add(("played".equals(m.optString("status"))?"Joué · ":"À venir · ")+m.optString("date")+" · "+matchName(m));if(m.optString("id").equals(id))chosen=i;}
        JSONObject selected=list.get(chosen);if(formation)formationMatch=selected.optString("id");else selectedMatch=selected.optString("id");
        target.addView(choice(labels,chosen,i->{if(formation)formationMatch=list.get(i).optString("id");else{selectedMatch=list.get(i).optString("id");livePlayerId="";}render();}));return selected;
    }
    private JSONObject matchClock(JSONObject match){
        JSONObject clock=match.optJSONObject("liveClock");if(clock!=null)return clock;
        JSONObject initial=new JSONObject();Store.put(initial,"phase","first");Store.put(initial,"elapsedSeconds",0);Store.put(initial,"startedAt",JSONObject.NULL);Store.put(initial,"firstEndSeconds",JSONObject.NULL);Store.put(initial,"halfMinutes",45);return initial;
    }
    private long elapsed(JSONObject match){JSONObject clock=matchClock(match);return LiveClock.elapsed(clock.optLong("elapsedSeconds"),clock.isNull("startedAt")?null:clock.optLong("startedAt"),System.currentTimeMillis());}
    private String clockLabel(JSONObject match){JSONObject clock=matchClock(match);return LiveClock.label(LiveClock.display(elapsed(match),clock.isNull("firstEndSeconds")?null:clock.optLong("firstEndSeconds"),clock.optInt("halfMinutes",45),clock.optString("phase","first")));}
    private JSONObject lineupFor(JSONObject match){
        JSONObject old=match.optJSONObject("liveLineup");if(old!=null)return old;
        JSONObject result=new JSONObject();List<String> starters=new ArrayList<>(),bench=new ArrayList<>();
        for(JSONObject f:db.teamRecords("formations"))if(match.optString("id").equals(f.optString("matchId"))){
            for(String id:lineup(f))if(!id.isEmpty()&&!starters.contains(id))starters.add(id);JSONArray ids=f.optJSONArray("benchIds");if(ids!=null)for(int i=0;i<ids.length();i++)if(!starters.contains(ids.optString(i)))bench.add(ids.optString(i));break;
        }
        JSONArray participants=match.optJSONArray("participantIds");if(starters.isEmpty()&&participants!=null)for(int i=0;i<participants.length();i++){String id=participants.optString(i);if(starters.size()<11)starters.add(id);else bench.add(id);}
        Store.put(result,"starters",new JSONArray(starters));Store.put(result,"bench",new JSONArray(bench));return result;
    }
    private Set<String> onPitch(JSONObject match){
        Set<String> active=new LinkedHashSet<>();JSONArray starters=lineupFor(match).optJSONArray("starters");if(starters!=null)for(int i=0;i<starters.length();i++)active.add(starters.optString(i));
        List<JSONObject> events=new ArrayList<>(db.events(match));events.sort(Comparator.comparingLong(e->e.has("elapsedSeconds")?e.optLong("elapsedSeconds"):(e.optInt("minute")+e.optInt("added"))*60L));
        for(JSONObject e:events)if(db.ownClub().equals(e.optString("clubId"))){String type=e.optString("type"),id=e.optString("playerId");if(type.equals("substitution")){active.remove(e.optString("relatedPlayerId"));active.add(id);}else if(type.equals("playerEnter"))active.add(id);else if(type.equals("playerExit"))active.remove(id);}
        return active;
    }
    private List<JSONObject> livePlayers(JSONObject match){
        if(!match.optBoolean("liveStarted"))return db.roster();List<JSONObject> result=new ArrayList<>();Set<String> ids=new LinkedHashSet<>();JSONObject lineup=lineupFor(match);
        for(String key:new String[]{"starters","bench"}){JSONArray players=lineup.optJSONArray(key);if(players!=null)for(int i=0;i<players.length();i++){String id=players.optString(i);JSONObject p=db.find("players",id);if(p!=null&&ids.add(id))result.add(p);}}
        return result;
    }
    private void clockCommand(JSONObject match,String command)throws Exception{
        JSONObject copy=Store.cloneObject(match),clock=Store.cloneObject(matchClock(match));long now=System.currentTimeMillis(),elapsed=elapsed(match);String phase=clock.optString("phase","first");
        require(!"played".equals(copy.optString("status")),"Ce match est terminé : utilisez la chronologie pour corriger ses faits.");
        if(command.equals("toggle")){
            JSONObject lineup=lineupFor(match);require(lineup.optJSONArray("starters").length()>0,"Préparez les titulaires dans Formation avant le coup d’envoi.");
            require(!phase.equals("ended"),"Le chronomètre est terminé.");
            if(!clock.isNull("startedAt")){Store.put(clock,"elapsedSeconds",elapsed);Store.put(clock,"startedAt",JSONObject.NULL);}
            else {Store.put(clock,"startedAt",now);if(phase.equals("break"))Store.put(clock,"phase","second");}
            Store.put(copy,"liveLineup",lineup);Store.put(copy,"liveStarted",true);
            LinkedHashSet<String> ids=new LinkedHashSet<>();for(String key:new String[]{"starters","bench"}){JSONArray list=lineup.optJSONArray(key);if(list!=null)for(int i=0;i<list.length();i++)ids.add(list.optString(i));}Store.put(copy,"participantIds",new JSONArray(ids));
        }else if(command.equals("half")){
            require(copy.optBoolean("liveStarted")&&phase.equals("first"),"Démarrez la première mi-temps avant la pause.");
            Store.put(clock,"phase","break");Store.put(clock,"elapsedSeconds",elapsed);Store.put(clock,"firstEndSeconds",elapsed);Store.put(clock,"startedAt",JSONObject.NULL);
        }else if(command.equals("finish")){
            Store.put(clock,"phase","ended");Store.put(clock,"elapsedSeconds",elapsed);Store.put(clock,"startedAt",JSONObject.NULL);Store.put(copy,"status","played");
            if(copy.optBoolean("liveStarted")){int[] scores=db.liveScore(copy);Store.put(copy,"homeScore",scores[0]);Store.put(copy,"awayScore",scores[1]);}
            else {if(!copy.has("homeScore")||copy.isNull("homeScore"))Store.put(copy,"homeScore",0);if(!copy.has("awayScore")||copy.isNull("awayScore"))Store.put(copy,"awayScore",0);}
        }
        Store.put(copy,"liveClock",clock);db.save("matches",copy);render();
    }
    private String eventLabel(String type){PcReference.Event event=PcReference.EVENTS.get(type);return type.equals("assist")?"Passe décisive":type.equals("note")?"Note":type.equals("yellowCard")?"Carton jaune":type.equals("redCard")?"Carton rouge":event==null?type:event.label;}
    private String eventGlyph(String type){
        PcReference.Event event=PcReference.EVENTS.get(type);String group=event==null?"match":event.group;
        return group.equals("attack")?"ball":group.equals("keeper")?"glove":group.equals("discipline")?"card":group.equals("defense")?"shield":group.equals("possession")?"exchange":group.equals("duels")?"bolt":"live";
    }
    private int eventColor(String type){PcReference.Event e=PcReference.EVENTS.get(type);String group=e==null?"match":e.group;return group.equals("attack")?0xff238553:group.equals("keeper")?0xff2476ad:group.equals("discipline")?0xffb33e4f:group.equals("defense")?0xff5353aa:0xff9a6b13;}
    private void facts(){
        LinearLayout selection=section("Rencontre");JSONObject m=matchPicker(selection,false);if(m==null)return;matchTeams(selection,m);
        boolean played="played".equals(m.optString("status"));JSONObject clock=matchClock(m);if(played)getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if(!played){
            clockText=strong(clockLabel(m),42,INK);clockText.setGravity(Gravity.CENTER);selection.addView(clockText);String phase=clock.optString("phase","first");
            TextView phaseText=text(phase.equals("second")?"Seconde mi-temps":phase.equals("break")?"Mi-temps":phase.equals("ended")?"Terminé":"Première mi-temps",14,MUTED);phaseText.setGravity(Gravity.CENTER);selection.addView(phaseText);
            selection.addView(primary(!clock.isNull("startedAt")?"Pause":m.optBoolean("liveStarted")?"Reprendre":"Coup d’envoi","clock",()->clockCommand(m,"toggle")));
            LinearLayout commands=row();Button half=button("Mi-temps",()->clockCommand(m,"half"));Button composition=button("Composition",()->{formationMatch=m.optString("id");navigate(8);});commands.addView(half,new LinearLayout.LayoutParams(0,-2,1));LinearLayout.LayoutParams cp=new LinearLayout.LayoutParams(0,-2,1);cp.leftMargin=dp(8);commands.addView(composition,cp);selection.addView(commands);clockHandler.post(clockTick);
        }else empty(selection,"Match terminé · les corrections gardent leur minute et leur historique.");
        LinearLayout actors=section("1 · Choisir le joueur");List<JSONObject> roster=played?db.roster():livePlayers(m);List<String> names=new ArrayList<>(),ids=new ArrayList<>();names.add("Sélectionner un joueur");ids.add("");for(JSONObject p:roster){names.add(Store.name(p)+" · "+positionCode(p)+(m.optBoolean("liveStarted")&&!played?(onPitch(m).contains(p.optString("id"))?" · Terrain":" · Banc"):""));ids.add(p.optString("id"));}
        if(!ids.contains(livePlayerId))livePlayerId="";actors.addView(choice(names,Math.max(0,ids.indexOf(livePlayerId)),i->{livePlayerId=ids.get(i);refreshKeepingScroll();}));
        if(!livePlayerId.isEmpty()){JSONObject player=db.find("players",livePlayerId);LinearLayout chosen=row();chosen.addView(portrait(player,72),new LinearLayout.LayoutParams(dp(54),dp(72)));LinearLayout name=column();name.setPadding(dp(10),0,0,0);name.addView(strong(Store.name(player),18,INK));name.addView(positionBadge(player));chosen.addView(name,new LinearLayout.LayoutParams(0,-2,1));actors.addView(chosen);}
        LinearLayout quick=section("2 · Saisir une action");GridLayout grid=new GridLayout(this);grid.setColumnCount(2);quick.addView(grid,new LinearLayout.LayoutParams(-1,-2));
        String[] types={"goal","assist","shotOnTarget","save","tackleWon","recovery","turnover","foul","yellow","red","substitution","opponentGoal"};
        for(String type:types){
            int color=type.equals("opponentGoal")?RED:eventColor(type);String title=type.equals("opponentGoal")?"But adverse":eventLabel(type);
            LinearLayout tile=row();tile.setGravity(Gravity.CENTER_VERTICAL);tile.setPadding(dp(10),dp(10),dp(8),dp(10));tile.setBackground(background((color&0xffffff)|0x16000000,(color&0xffffff)|0x55000000));tile.addView(icon(type.equals("assist")?"exchange":eventGlyph(type),color,26));
            TextView label=strong(title,15,color);label.setPadding(dp(8),0,0,0);label.setMaxLines(2);tile.addView(label,new LinearLayout.LayoutParams(0,-2,1));
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=0;lp.height=dp(72);lp.setGravity(Gravity.FILL);lp.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);lp.setMargins(dp(3),dp(3),dp(3),dp(3));grid.addView(tile,lp);tap(tile,()->quickEvent(m,type));
        }
        if(db.canUndo(m))quick.addView(button("Annuler la dernière saisie",()->{db.undoEvent(m);refreshKeepingScroll();}));
        quick.addView(button("Toutes les actions / saisie détaillée",()->eventForm(m,null)));
        LinearLayout timeline=section("Chronologie");if(db.canUndo(m))timeline.addView(button("Annuler la dernière saisie",()->{db.undoEvent(m);render();}));
        List<JSONObject> events=new ArrayList<>(db.events(m));events.sort((x,y)->Integer.compare(y.optInt("minute")+y.optInt("added"),x.optInt("minute")+x.optInt("added")));
        if(events.isEmpty())empty(timeline,"Aucune action enregistrée.");
        for(JSONObject e:events){
            LinearLayout event=row();event.setMinimumHeight(dp(64));event.setPadding(dp(4),dp(8),0,dp(8));event.addView(icon(eventGlyph(e.optString("type")),eventColor(e.optString("type")),24));
            LinearLayout copy=column();copy.setPadding(dp(10),0,dp(6),0);copy.addView(strong(e.optInt("minute")+"′"+(e.optInt("added")>0?" +"+e.optInt("added"):"")+" · "+eventLabel(e.optString("type")),15,INK));
            String actor=e.optString("playerId").isEmpty()?db.clubName(e.optString("clubId")):Store.name(db.find("players",e.optString("playerId")));copy.addView(text(actor,13,MUTED));if(!e.optString("relatedPlayerId").isEmpty())copy.addView(text((e.optString("type").equals("substitution")?"Sortant : ":"Passeur : ")+Store.name(db.find("players",e.optString("relatedPlayerId"))),12,MUTED));event.addView(copy,new LinearLayout.LayoutParams(0,-2,1));
            event.addView(iconButton("pencil","Modifier ce fait",()->eventForm(m,e)),new LinearLayout.LayoutParams(dp(48),dp(48)));timeline.addView(event);
        }
        if(!played)body.addView(button("Terminer le match",()->new AlertDialog.Builder(this).setTitle("Terminer la rencontre ?").setMessage("Le chronomètre sera arrêté et le résultat enregistré.").setNegativeButton("Continuer",null).setPositiveButton("Terminer",(d,w)->run(()->clockCommand(m,"finish"))).show()));
    }
    private void quickEvent(JSONObject match,String type)throws Exception{
        if("played".equals(match.optString("status"))||!match.optBoolean("liveStarted")||type.equals("substitution")){eventForm(match,null,type);return;}
        boolean opponent=type.equals("opponentGoal");require(opponent||!livePlayerId.isEmpty(),"Choisissez d’abord le joueur concerné.");
        if(!opponent){boolean selected=false;for(JSONObject p:livePlayers(match))selected|=livePlayerId.equals(p.optString("id"));require(selected,"Choisissez un joueur sur la feuille de match.");if(!Arrays.asList("yellow","red","white","secondYellow","assist").contains(type))require(onPitch(match).contains(livePlayerId),"Ce joueur est sur le banc. Enregistrez d’abord son entrée en jeu.");}
        if(type.equals("assist")){
            JSONObject goal=null;for(JSONObject e:db.events(match))if(e.optString("type").equals("goal")&&db.ownClub().equals(e.optString("clubId")))goal=e;
            require(goal!=null,"Enregistrez d’abord le but.");require(goal.optString("relatedPlayerId").isEmpty()&&!goal.optString("playerId").equals(livePlayerId),"Le dernier but doit avoir un buteur différent et une passe libre.");
            JSONObject copy=Store.cloneObject(goal);Store.put(copy,"relatedPlayerId",livePlayerId);db.editEvent(match,copy,"",false);announce("Passe décisive enregistrée");refreshKeepingScroll();return;
        }
        JSONObject clock=matchClock(match);long seconds=LiveClock.display(elapsed(match),clock.isNull("firstEndSeconds")?null:clock.optLong("firstEndSeconds"),clock.optInt("halfMinutes",45),clock.optString("phase","first"));
        JSONObject event=Store.object("id",Store.id(),"type",opponent?"goal":type,"clubId",opponent?(db.ownClub().equals(match.optString("homeClubId"))?match.optString("awayClubId"):match.optString("homeClubId")):db.ownClub(),"playerId",opponent?"":livePlayerId,"source","tablet");
        int minute=(int)Math.ceil(seconds/60.0),limit=clock.optInt("halfMinutes",45)*(clock.optString("phase").equals("second")?2:1);
        Store.put(event,"minute",Math.min(limit,minute));Store.put(event,"added",Math.max(0,minute-limit));Store.put(event,"elapsedSeconds",elapsed(match));Store.put(event,"recordedAt",java.time.Instant.now().toString());db.editEvent(match,event,"",true);announce(eventLabel(opponent?"goal":type)+" enregistré"+(opponent?" · Adversaire":" · "+Store.name(db.find("players",livePlayerId))));refreshKeepingScroll();
    }
    private void eventForm(JSONObject match){eventForm(match,null);}
    private void eventForm(JSONObject match,JSONObject existing){eventForm(match,existing,"goal");}
    private void eventForm(JSONObject match,JSONObject existing,String initialType){
        JSONObject event=existing==null?Store.object("id",Store.id(),"type",initialType.equals("opponentGoal")?"goal":initialType,"clubId",initialType.equals("opponentGoal")?(db.ownClub().equals(match.optString("homeClubId"))?match.optString("awayClubId"):match.optString("homeClubId")):db.ownClub(),"playerId",initialType.equals("opponentGoal")||initialType.equals("substitution")?"":livePlayerId,"relatedPlayerId",initialType.equals("substitution")?livePlayerId:""):Store.cloneObject(existing);Form f=new Form();
        JSONObject clock=matchClock(match);long atOpening=elapsed(match),display=LiveClock.display(atOpening,clock.isNull("firstEndSeconds")?null:clock.optLong("firstEndSeconds"),clock.optInt("halfMinutes",45),clock.optString("phase","first"));int limit=clock.optInt("halfMinutes",45)*(clock.optString("phase").equals("second")?2:1);
        String initialMinute=event.optString("minute",String.valueOf(Math.min(limit,(int)Math.ceil(display/60.0)))),initialAdded=event.optString("added",String.valueOf(Math.max(0,(int)Math.ceil(display/60.0)-limit)));
        f.group("Action et minute","clock");f.pair("minute","Minute",initialMinute,true,"added","Temps additionnel",initialAdded,true);
        List<String> labels=new ArrayList<>(),types=new ArrayList<>();for(PcReference.Event def:PcReference.EVENTS.values()){labels.add(def.label);types.add(def.key);}labels.add("Passe décisive (saisie historique)");types.add("assist");f.pick("type","Type d’action",labels,types,event.optString("type","goal"));
        f.group("Équipe et joueurs","users");f.pick("clubId","Équipe",Arrays.asList(db.clubName(match.optString("homeClubId")),db.clubName(match.optString("awayClubId"))),Arrays.asList(match.optString("homeClubId"),match.optString("awayClubId")),event.optString("clubId",db.ownClub()));
        List<JSONObject> available=new ArrayList<>(db.roster());for(String key:new String[]{"playerId","relatedPlayerId"}){String id=event.optString(key);JSONObject historical=db.find("players",id);if(historical!=null&&!available.contains(historical))available.add(historical);}
        f.records("playerId","Joueur / entrant",available,event.optString("playerId"),true);f.records("relatedPlayerId","Passeur / joueur sortant",available,event.optString("relatedPlayerId"),true);f.group("Compléments","pencil");f.note("note","Commentaire",event.optString("note"));
        CheckBox score=new CheckBox(this);score.setText(R.string.update_goal_score);score.setMinHeight(dp(48));score.setChecked(!"played".equals(match.optString("status")));f.box.addView(score);
        if(existing!=null)f.box.addView(button("Supprimer ce fait",()->new AlertDialog.Builder(this).setTitle("Supprimer cette action ?").setMessage("La suppression pourra être annulée depuis la chronologie.").setNegativeButton("Conserver",null).setPositiveButton("Supprimer",(d,w)->run(()->{db.editEvent(match,null,existing.optString("id"),score.isChecked());f.dismiss();render();})).show()));
        f.show(existing==null?"Ajouter un fait":"Corriger le fait",()->{
            String type=f.get("type");PcReference.Event definition=PcReference.EVENTS.get(type);boolean optional=definition!=null&&(definition.mode.equals("optional")||definition.mode.equals("neutral"));
            require(optional||!f.get("playerId").isEmpty()||!f.get("clubId").equals(db.ownClub()),"Choisissez le joueur concerné.");
            require(f.get("clubId").equals(db.ownClub())||f.get("playerId").isEmpty(),"Pour une action adverse, laissez le joueur vide.");
            if(type.equals("substitution")){
                require(!f.get("relatedPlayerId").isEmpty()&&!f.get("relatedPlayerId").equals(f.get("playerId")),"Choisissez deux joueurs différents pour le remplacement.");
                if(existing==null&&match.optBoolean("liveStarted")&&!"played".equals(match.optString("status"))){Set<String> active=onPitch(match);require(active.contains(f.get("relatedPlayerId"))&&!active.contains(f.get("playerId")),"Choisissez un sortant sur le terrain et un entrant sur le banc.");Set<String> selected=new HashSet<>();for(JSONObject p:livePlayers(match))selected.add(p.optString("id"));require(selected.contains(f.get("playerId")),"Le remplaçant doit figurer sur la feuille de match.");}
            }
            if(definition!=null&&definition.mode.equals("assist")&&!f.get("relatedPlayerId").isEmpty())require(!f.get("relatedPlayerId").equals(f.get("playerId")),"Le buteur et le passeur doivent être différents.");
            int minute=number(f.get("minute")),added=number(f.get("added"));Store.put(event,"minute",minute);Store.put(event,"added",added);Store.put(event,"type",type);Store.put(event,"clubId",f.get("clubId"));Store.put(event,"playerId",f.get("playerId"));
            Store.put(event,"relatedPlayerId",type.equals("substitution")||definition!=null&&definition.mode.equals("assist")?f.get("relatedPlayerId"):"");Store.put(event,"note",f.get("note"));boolean currentTime=existing==null&&match.optBoolean("liveStarted")&&!"played".equals(match.optString("status"))&&f.get("minute").equals(initialMinute)&&f.get("added").equals(initialAdded);
            Store.put(event,"source",currentTime?"tablet":"correction");Store.put(event,"elapsedSeconds",currentTime?atOpening:(minute+added)*60L);Store.put(event,"recordedAt",java.time.Instant.now().toString());db.editEvent(match,event,"",score.isChecked());
        });
    }
    @Override protected void onStop(){super.onStop();clockHandler.removeCallbacks(clockTick);}
    @Override protected void onResume(){super.onResume();if(screen==4&&clockText!=null){clockHandler.removeCallbacks(clockTick);clockHandler.post(clockTick);}}
    private int playerPoints(JSONObject p){Map<String,Integer> s=db.stats(p);return s.get("goals")*3+s.get("assists")*2+s.get("save")+s.get("wins")+s.get("matches");}
    private String positionCategory(String role){if(role.equals("G"))return "G";if(Arrays.asList("DG","DC","DD").contains(role))return "D";if(Arrays.asList("AG","AD","AT","BU").contains(role))return "A";return "M";}
    private void bestTeam(){
        LinearLayout controls=section("Schéma de l’équipe type");controls.addView(choice(Arrays.asList(SYSTEMS),bestSystem,i->{bestSystem=i;render();}));
        empty(controls,"Sélection indicative selon les postes et les performances de la saison. Vos compositions enregistrées restent inchangées.");
        Set<String> used=new HashSet<>();List<JSONObject> candidates=db.roster();List<String> ids=new ArrayList<>();
        for(String role:ROLES[bestSystem]){JSONObject best=null;int bestScore=Integer.MIN_VALUE;
            for(JSONObject p:candidates){if(used.contains(p.optString("id")))continue;String pos=p.optString("position");int fit=pos.equals(role)?10000:positionCategory(pos).equals(positionCategory(role))?5000:0;int points=fit+playerPoints(p);if(points>bestScore){best=p;bestScore=points;}}
            if(best==null)ids.add("");else{used.add(best.optString("id"));ids.add(best.optString("id"));}
        }
        pitch(SYSTEMS[bestSystem],ids,null);
        LinearLayout list=section("Les joueurs retenus");for(int i=0;i<ids.size();i++){String id=ids.get(i);if(id.isEmpty())continue;JSONObject p=db.find("players",id);actionRow(list,"shirt",Store.name(p),ROLES[bestSystem][i]+" · "+playerPoints(p)+" points",()->{playerId=id;screen=1;profileTab=1;render();});}
    }
    private void statistics(boolean best){
        if(best){bestTeam();return;}List<JSONObject> players=db.roster();players.sort((a,b)->Integer.compare(playerPoints(b),playerPoints(a)));
        int goals=0,assists=0;for(JSONObject p:players){goals+=db.stats(p).get("goals");assists+=db.stats(p).get("assists");}
        tiles(body,new String[]{"Joueurs","Buts","Passes"},new String[]{""+players.size(),""+goals,""+assists},new String[]{"users","ball","stats"});
        LinearLayout c=section("Performances en championnat");empty(c,"Saison active · matchs joués avec score renseigné.");
        if(players.isEmpty())empty(c,"Aucun joueur enregistré pour cette saison.");
        for(JSONObject p:players){
            Map<String,Integer> s=db.stats(p);actionRow(c,"users",Store.name(p),p.optString("position")+" · "+s.get("matches")+" matchs · "+s.get("goals")+" buts · "+s.get("assists")+" passes",()->{playerId=p.optString("id");profileTab=1;screen=1;render();});
        }
    }
    private JSONObject standingRecord(){
        List<JSONObject> records=db.teamRecords("standings");if(!records.isEmpty())return records.get(0);
        JSONObject record=Store.object("id",Store.id(),"teamId",db.teamId(),"seasonId",db.seasonId(),"name","Championnat");
        Store.put(record,"rows",new JSONArray().put(Store.object("clubId",db.ownClub(),"wins","0","draws","0","losses","0","goalsFor","0","goalsAgainst","0")));return record;
    }
    private int standingPoints(JSONObject row){return Math.max(0,row.optInt("wins"))*3+Math.max(0,row.optInt("draws"));}
    private int standingDifference(JSONObject row){return Math.max(0,row.optInt("goalsFor"))-Math.max(0,row.optInt("goalsAgainst"));}
    private void standings(){
        JSONObject record=standingRecord();LinearLayout summary=section(record.optString("name","Championnat"));empty(summary,"Classement saisi pour cette équipe et cette saison, comme sur le PC.");
        summary.addView(button("Compétition et participants",()->{
            Form f=new Form();f.group("Championnat","trophy");f.field("name","Nom de la compétition",record.optString("name","Championnat"),false);
            Set<String> used=new HashSet<>();for(JSONObject row:Store.list(record.optJSONArray("rows")))used.add(row.optString("clubId"));List<JSONObject> available=new ArrayList<>();for(JSONObject club:db.all("clubs"))if(!used.contains(club.optString("id")))available.add(club);
            f.records("club","Ajouter un club",available,"",true);
            f.show("Gérer le classement",()->{require(!db.teamId().isEmpty(),"Choisissez une équipe.");JSONObject copy=Store.cloneObject(record);Store.put(copy,"name",f.get("name").isEmpty()?"Championnat":f.get("name"));if(!f.get("club").isEmpty())copy.optJSONArray("rows").put(Store.object("clubId",f.get("club"),"wins","0","draws","0","losses","0","goalsFor","0","goalsAgainst","0"));db.save("standings",copy);});
        }));
        List<JSONObject> rows=Store.list(record.optJSONArray("rows"));rows.removeIf(row->db.find("clubs",row.optString("clubId"))==null);
        rows.sort((x,y)->{int result=Integer.compare(standingPoints(y),standingPoints(x));if(result==0)result=Integer.compare(standingDifference(y),standingDifference(x));if(result==0)result=Integer.compare(y.optInt("goalsFor"),x.optInt("goalsFor"));if(result==0)result=Integer.compare(x.optInt("goalsAgainst"),y.optInt("goalsAgainst"));return result==0?db.clubName(x.optString("clubId")).compareToIgnoreCase(db.clubName(y.optString("clubId"))):result;});
        for(int i=0;i<rows.size();i++){
            JSONObject row=rows.get(i);boolean own=db.ownClub().equals(row.optString("clubId"));LinearLayout c=card(body);if(own)c.setBackground(background(0xffedf5ff,0xffbbd0ea));LinearLayout title=row();
            TextView rank=strong(String.valueOf(i+1),18,BLUE);rank.setGravity(Gravity.CENTER);title.addView(rank,new LinearLayout.LayoutParams(dp(26),-2));title.addView(crest(row.optString("clubId")));TextView name=strong(db.clubName(row.optString("clubId")),16,INK);name.setPadding(dp(8),0,dp(6),0);title.addView(name,new LinearLayout.LayoutParams(0,-2,1));
            LinearLayout points=column();TextView value=strong(String.valueOf(standingPoints(row)),23,BLUE);value.setGravity(Gravity.CENTER);points.addView(value);TextView label=text("points",12,MUTED);label.setGravity(Gravity.CENTER);points.addView(label);title.addView(points);c.addView(title);
            LinearLayout numbers=row();String[] labels={"MJ","G","N","P","BP","BC","DB"};int wins=Math.max(0,row.optInt("wins")),draws=Math.max(0,row.optInt("draws")),losses=Math.max(0,row.optInt("losses"));int[] values={wins+draws+losses,wins,draws,losses,Math.max(0,row.optInt("goalsFor")),Math.max(0,row.optInt("goalsAgainst")),standingDifference(row)};
            for(int n=0;n<labels.length;n++){LinearLayout metric=column();metric.setGravity(Gravity.CENTER);metric.addView(text(labels[n],12,MUTED));metric.addView(strong(String.valueOf(values[n]),15,INK));numbers.addView(metric,new LinearLayout.LayoutParams(0,-2,1));}c.addView(numbers);
            LinearLayout bottom=row();JSONArray form=row.optJSONArray("form");LinearLayout results=row();if(form!=null)for(int n=Math.max(0,form.length()-5);n<form.length();n++){String outcome=form.optString(n);int color=outcome.equals("W")?0xff217447:outcome.equals("L")?RED:MUTED;TextView dot=strong(outcome.equals("W")?"V":outcome.equals("L")?"D":outcome.equals("D")?"N":"·",12,color);dot.setGravity(Gravity.CENTER);dot.setBackground(background((color&0xffffff)|0x18000000,0));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(dp(26),dp(26));lp.rightMargin=dp(4);results.addView(dot,lp);}bottom.addView(results,new LinearLayout.LayoutParams(0,-2,1));bottom.addView(iconButton("pencil","Modifier le bilan de "+db.clubName(row.optString("clubId")),()->standingForm(record,row)),new LinearLayout.LayoutParams(dp(48),dp(48)));c.addView(bottom);
        }if(rows.isEmpty())empty(summary,"Ajoutez les clubs participants.");
    }
    private void standingForm(JSONObject record,JSONObject original){
        Form f=new Form();f.group(db.clubName(original.optString("clubId")),"club");f.pair("wins","Victoires",original.optString("wins","0"),true,"draws","Nuls",original.optString("draws","0"),true);f.field("losses","Défaites",original.optString("losses","0"),true);
        f.group("Buts","ball");f.pair("goalsFor","Buts pour",original.optString("goalsFor","0"),true,"goalsAgainst","Buts contre",original.optString("goalsAgainst","0"),true);
        f.show("Bilan du club",()->{JSONObject copy=Store.cloneObject(record);for(JSONObject row:Store.list(copy.optJSONArray("rows")))if(original.optString("clubId").equals(row.optString("clubId")))for(String field:f.fields.keySet())Store.put(row,field,number(f.get(field)));db.save("standings",copy);});
    }
    private JSONObject formationFor(String match){for(JSONObject f:db.teamRecords("formations"))if(match.equals(f.optString("matchId")))return f;JSONObject f=Store.object("id",Store.id(),"teamId",db.teamId(),"seasonId",db.seasonId(),"matchId",match,"formation","4-3-3");Store.put(f,"assignments",new JSONObject());Store.put(f,"benchIds",new JSONArray());return f;}
    private int[] pitchRows(String system){return TacticalLayout.rows(system);}
    private List<String> lineup(JSONObject saved){
        String system=saved.optString("formation","4-3-3");if(!Arrays.asList(SYSTEMS).contains(system))system="4-3-3";
        JSONObject a=saved.optJSONObject("assignments");List<String> ids=new ArrayList<>();int index=0,row=0;
        for(int count:pitchRows(system)){for(int col=0;col<count;col++){String key=row+"-"+col;ids.add(a==null?"":a.has("slot-"+index)?a.optString("slot-"+index):a.optString(key));index++;}row++;}
        return ids;
    }
    private void pitch(String system,List<String> ids,Action edit){
        LinearLayout field=column();field.setPadding(dp(8),dp(18),dp(8),dp(18));field.setBackground(new PitchDrawable());field.setClipToOutline(true);
        LinearLayout.LayoutParams flp=new LinearLayout.LayoutParams(-1,-2);flp.bottomMargin=dp(12);body.addView(field,flp);
        int index=0,systemIndex=Math.max(0,Arrays.asList(SYSTEMS).indexOf(system));
        for(int count:pitchRows(system)){
            LinearLayout line=row();line.setGravity(Gravity.CENTER);LinearLayout.LayoutParams rlp=new LinearLayout.LayoutParams(-1,-2);rlp.bottomMargin=dp(14);field.addView(line,rlp);
            for(int col=0;col<count;col++){
                String id=index<ids.size()?ids.get(index):"";JSONObject p=db.find("players",id);
                LinearLayout slot=column();slot.setGravity(Gravity.CENTER);slot.setPadding(dp(3),dp(3),dp(3),dp(3));slot.setBackground(background(p==null?0x44293e58:0xfaffffff,p==null?0x99ffffff:0));slot.setClipToOutline(true);
                if(p!=null)slot.addView(portrait(p,0));else {ImageView plus=icon("plus",Color.WHITE,28);slot.addView(plus,new LinearLayout.LayoutParams(dp(28),dp(64)));}
                TextView name=strong(p==null?"Choisir":Store.name(p),11,p==null?Color.WHITE:INK);name.setGravity(Gravity.CENTER);name.setSingleLine(true);name.setEllipsize(TextUtils.TruncateAt.END);slot.addView(name,new LinearLayout.LayoutParams(-1,dp(23)));
                TextView role=strong(ROLES[systemIndex][Math.min(index,10)],12,p==null?Color.WHITE:roleColor(ROLES[systemIndex][Math.min(index,10)]));role.setGravity(Gravity.CENTER);slot.addView(role,new LinearLayout.LayoutParams(-1,dp(22)));
                LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.setMargins(dp(3),0,dp(3),0);line.addView(slot,lp);slot.setContentDescription(role.getText()+", "+(p==null?"poste libre":Store.name(p)));
                if(edit!=null)tap(slot,edit);else if(p!=null){final String player=id;tap(slot,()->{playerId=player;screen=1;render();});}index++;
            }
        }
    }
    private void formation(){
        LinearLayout controls=section("Préparer la composition");JSONObject m=matchPicker(controls,true);if(m==null)return;
        JSONObject saved=formationFor(m.optString("id"));String system=saved.optString("formation","4-3-3");if(!Arrays.asList(SYSTEMS).contains(system))system="4-3-3";
        controls.addView(strong(system+" · "+matchName(m),15,INK));empty(controls,"Touchez un poste pour modifier la composition.");
        pitch(system,lineup(saved),()->formationEditor(saved));
        body.addView(primary("Modifier la composition","pitch",()->formationEditor(saved)));gap(body,12);
        LinearLayout staff=section("Encadrement");detailPair(staff,"Coach",saved.optString("coachName","À définir"),"Capitaine",Store.name(db.find("players",saved.optString("captainId"))));
        LinearLayout bench=section("Banc de touche");List<JSONObject> reserves=new ArrayList<>();JSONArray ids=saved.optJSONArray("benchIds");
        if(ids!=null)for(int i=0;i<ids.length();i++){JSONObject p=db.find("players",ids.optString(i));if(p!=null)reserves.add(p);}
        if(reserves.isEmpty())empty(bench,"Aucun remplaçant sélectionné.");else playerGrid(bench,reserves,false);
        empty(bench,"Une blessure actuelle ne retire jamais un joueur d’une composition enregistrée.");
    }
    private void formationEditor(JSONObject saved){
        JSONObject copy=Store.cloneObject(saved);JSONObject original=copy.optJSONObject("assignments")==null?new JSONObject():copy.optJSONObject("assignments");JSONArray originalBench=copy.optJSONArray("benchIds");List<JSONObject> eligiblePlayers=new ArrayList<>(db.roster());Set<String> known=new HashSet<>();for(JSONObject p:eligiblePlayers)known.add(p.optString("id"));Set<String> historical=new LinkedHashSet<>();for(Iterator<String> it=original.keys();it.hasNext();)historical.add(original.optString(it.next()));if(originalBench!=null)for(int i=0;i<originalBench.length();i++)historical.add(originalBench.optString(i));for(String id:historical)if(!id.isEmpty()&&known.add(id)){JSONObject p=db.find("players",id);eligiblePlayers.add(p==null?Store.object("id",id,"name","Joueur archivé"):p);}List<String> labels=new ArrayList<>(),ids=new ArrayList<>();labels.add("Poste vide");ids.add("");for(JSONObject p:eligiblePlayers){ids.add(p.optString("id"));labels.add(Store.name(p)+" · "+p.optString("position")+(db.injured(p)?" · ⚕ Blessé":""));}
        Form f=new Form();f.group("Encadrement et tactique","pitch");f.pick("formation","Schéma",SYSTEMS,copy.optString("formation","4-3-3"));f.field("coachName","Coach",copy.optString("coachName"),false);
        // Keep original slot keys when opening a PC composition; do not normalize history.
        Set<String> previousKeys=new LinkedHashSet<>();for(Iterator<String> it=original.keys();it.hasNext();)previousKeys.add(it.next());List<String> slotKeys=TacticalLayout.savedKeys(copy.optString("formation","4-3-3"),previousKeys);
        int systemIndex=Math.max(0,Arrays.asList(SYSTEMS).indexOf(copy.optString("formation","4-3-3")));
        f.group("Les titulaires","shirt");List<TextView> roleLabels=new ArrayList<>();
        for(int i=0;i<slotKeys.size();i++){String key=slotKeys.get(i);List<String> selectableIds=new ArrayList<>(),selectableLabels=new ArrayList<>();for(int n=0;n<ids.size();n++){String id=ids.get(n);if(id.isEmpty()||id.equals(original.optString(key))||!db.injured(db.find("players",id))){selectableIds.add(id);selectableLabels.add(labels.get(n));}}f.pick(key,ROLES[systemIndex][i%11]+" · Titulaire "+(i+1),selectableLabels,selectableIds,original.optString(key));roleLabels.add((TextView)f.box.getChildAt(f.box.getChildCount()-2));}
        f.picks.get("formation").setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){public void onNothingSelected(AdapterView<?> v){}public void onItemSelected(AdapterView<?> parent,View view,int selected,long id){for(int i=0;i<roleLabels.size();i++)roleLabels.get(i).setText(getString(R.string.starter_role,ROLES[selected][i%11],i+1));}});
        LinearLayout benchBox=column();f.group("Banc de touche","users");f.box.addView(benchBox);Map<String,CheckBox> checks=new LinkedHashMap<>();
        for(JSONObject p:eligiblePlayers){CheckBox cb=new CheckBox(this);cb.setText(db.injured(p)?getString(R.string.injured_player,Store.name(p)):Store.name(p));cb.setTextColor(db.injured(p)?RED:INK);cb.setTextSize(15);cb.setMinHeight(dp(48));String id=p.optString("id");if(originalBench!=null)for(int i=0;i<originalBench.length();i++)if(id.equals(originalBench.optString(i)))cb.setChecked(true);if(db.injured(p)&&!cb.isChecked())cb.setEnabled(false);benchBox.addView(cb);checks.put(id,cb);}
        f.group("Capitaine","shield");f.records("captainId","Capitaine (doit être titulaire)",eligiblePlayers,copy.optString("captainId"),true);
        f.show("Composition",()->{
            JSONObject result=new JSONObject();Set<String> selected=new LinkedHashSet<>();Set<String> previous=new HashSet<>();for(Iterator<String> it=original.keys();it.hasNext();)previous.add(original.optString(it.next()));if(originalBench!=null)for(int i=0;i<originalBench.length();i++)previous.add(originalBench.optString(i));
            for(String key:slotKeys){String id=f.get(key);if(id.isEmpty())continue;require(selected.add(id),"Un joueur ne peut occuper deux postes");require(previous.contains(id)||!db.injured(db.find("players",id)),"Ce joueur est blessé : nouvelle sélection impossible");Store.put(result,key,id);}
            String captain=f.get("captainId");require(captain.isEmpty()||selected.contains(captain),"Le capitaine doit être titulaire");JSONArray bench=new JSONArray();for(String id:checks.keySet())if(checks.get(id).isChecked()){require(selected.add(id),"Un titulaire ne peut aussi être sur le banc");require(previous.contains(id)||!db.injured(db.find("players",id)),"Ce remplaçant est blessé : nouvelle sélection impossible");bench.put(id);}
            Store.put(copy,"assignments",result);Store.put(copy,"benchIds",bench);Store.put(copy,"participantIds",new JSONArray(selected));Store.put(copy,"captainId",captain);Store.put(copy,"formation",f.get("formation"));Store.put(copy,"coachName",f.get("coachName"));db.saveComposition(copy);
        });
    }
    private void settings(){
        LinearLayout local=section("Votre application");LinearLayout identity=row();identity.addView(icon("shield",BLUE,28));TextView label=strong("SR1 FOOT · Données locales",16,INK);label.setPadding(dp(10),0,0,0);identity.addView(label);local.addView(identity);empty(local,"Gratuit · sans compte · sans abonnement");
        LinearLayout team=section("Équipe et saison");team.addView(strong(teamName(),16,INK));team.addView(button("Choisir la saison",this::seasonDialog));team.addView(button("Gérer les clubs et équipes",()->navigate(2)));
        LinearLayout backups=section("Sauvegardes");
        backups.addView(primary("Exporter mes données","download",()->{pendingExport=db.export().getBytes(StandardCharsets.UTF_8);createDocument("application/json","SR1-Foot-Android.json");}));
        backups.addView(button("Importer une sauvegarde",()->new AlertDialog.Builder(this).setTitle("Remplacer les données Android ?").setMessage("L’import remplacera uniquement les données de cette application Android. Exportez une sauvegarde pour les conserver.").setNegativeButton("Annuler",null).setPositiveButton("Choisir le fichier",(d,w)->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,IMPORT);}).show()));
        empty(backups,"Conservez une copie avant un import ou une désinstallation. Les fichiers d’origine du PC ne sont jamais modifiés.");
        LinearLayout about=section("À propos");empty(about,"Version Android native 0.3 · interface tactile. L’application fonctionne sans connexion au PC.");
        if(db.all("teams").isEmpty())about.addView(button("Créer un exemple fictif pour tester",this::demo));
    }
    private void createDocument(String type,String name){Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(type);i.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(i,EXPORT);}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(result!=RESULT_OK||data==null||data.getData()==null){pendingExport=null;photoResult=null;return;}Uri uri=data.getData();run(()->{if(request==EXPORT){require(pendingExport!=null,"Export interrompu : relance l’export");try(OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("Fichier inaccessible");out.write(pendingExport);}pendingExport=null;Toast.makeText(this,"Fichier exporté",Toast.LENGTH_SHORT).show();}else{byte[] bytes;try(InputStream in=getContentResolver().openInputStream(uri)){if(in==null)throw new IOException("Fichier inaccessible");bytes=Store.readStream(in,64*1024*1024);}require(bytes.length<=64*1024*1024,"Fichier trop volumineux (64 Mo maximum)");if(request==IMPORT){db.importBackup(new String(bytes,StandardCharsets.UTF_8));selectedMatch="";formationMatch="";render();}else if(request==PHOTO){require(bytes.length<=4*1024*1024,"Choisis une photo de moins de 4 Mo");BitmapFactory.Options bounds=new BitmapFactory.Options();bounds.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,bounds);require(bounds.outWidth>0&&bounds.outHeight>0,"Image non reconnue");if(photoResult!=null)photoResult.accept("data:image/png;base64,"+Base64.encodeToString(bytes,Base64.NO_WRAP));photoResult=null;}}});}
    private void demo()throws Exception{require(db.all("teams").isEmpty()&&db.all("players").isEmpty()&&db.all("clubs").isEmpty(),"L’exemple n’est disponible que lorsque la base est vide.");JSONObject club=Store.object("id",Store.id(),"name","Club Démo","city","Ville exemple"),away=Store.object("id",Store.id(),"name","Adversaire Démo"),team=Store.object("id",Store.id(),"name","Équipe Démo","clubId",club.optString("id"),"format","11");db.save("clubs",club);db.save("clubs",away);db.save("teams",team);db.setting("activeTeamId",team.optString("id"));for(int i=0;i<18;i++)db.save("players",Store.object("id",Store.id(),"teamId",team.optString("id"),"clubId",club.optString("id"),"seasonId","","firstName","Joueur","lastName",String.valueOf(i+1),"position",POSITIONS[i%POSITIONS.length]));JSONObject m=Store.object("id",Store.id(),"teamId",team.optString("id"),"seasonId","","date",LocalDate.now().toString(),"time","20:00","competition","Amicale","status","planned","homeClubId",club.optString("id"),"awayClubId",away.optString("id"));db.save("matches",m);render();}
}
