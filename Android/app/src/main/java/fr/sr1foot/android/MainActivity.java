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
    private JSONObject formationDraft;
    private static final int BENCH_DROP = -1;
    private int bestSystem;
    private byte[] pendingExport;
    private java.util.function.Consumer<String> photoResult;
    private File cameraCapture;
    private static final int IMPORT=10, EXPORT=11, PHOTO=12, CAMERA=13;
    private static final int INK=0xff293e58, MUTED=0xff596b82, BLUE=0xff395a82, RED=0xffb73350;
    private static final String[] MODULES={"Tableau de bord","Effectif joueurs","Clubs et équipes","Rencontres","Faits de match","Classement","Statistiques","Équipe type","Formation","Paramètres et sauvegardes"};
    private static final String[] POSITIONS={"G","DG","DC","DD","MDC","MC","MOC","MG","MD","AG","AD","AT","BU"};
    private static final String[] SYSTEMS=TacticalLayout.SYSTEMS;
    private static final String[][] ROLES=TacticalLayout.ROLES;
    interface Action { void run() throws Exception; }
    private void run(Action action){try{action.run();}catch(Exception e){showStyledDialog(new AlertDialog.Builder(this).setTitle("Action impossible").setMessage(e.getMessage()==null?e.toString():e.getMessage()).setPositiveButton("OK",null),BLUE);}}
    @Override public void onCreate(Bundle saved){super.onCreate(saved);try{db=new Store(this);if(saved!=null){screen=saved.getInt("screen");selectedMatch=saved.getString("match","");formationMatch=saved.getString("formation","");playerId=saved.getString("player","");livePlayerId=saved.getString("livePlayer","");rosterQuery=saved.getString("query","");profileTab=saved.getInt("profileTab",0);calendarFilter=saved.getInt("calendarFilter",1);rosterFilter=saved.getInt("rosterFilter",0);
        String draft=saved.getString("formationDraft");
        if(screen==8&&draft!=null)formationDraft=new JSONObject(draft);
    }render();}catch(Exception e){TextView error=new TextView(this);error.setPadding(24,60,24,24);error.setText(getString(R.string.storage_error,String.valueOf(e.getMessage())));setContentView(error);}}
    @Override public void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putInt("screen",screen);out.putString("match",selectedMatch);out.putString("formation",formationMatch);out.putString("player",playerId);out.putString("livePlayer",livePlayerId);out.putString("query",rosterQuery);out.putInt("profileTab",profileTab);out.putInt("calendarFilter",calendarFilter);out.putInt("rosterFilter",rosterFilter);
        if(formationDraft!=null)out.putString("formationDraft",formationDraft.toString());
    }
    private int dp(int n){return Math.round(getResources().getDisplayMetrics().density*n);}
    private GradientDrawable background(int color,int border){
        return background(color,border,14);
    }
    private GradientDrawable background(int color,int border,int radius){
        GradientDrawable b=new GradientDrawable(); b.setColor(color); b.setCornerRadius(dp(radius));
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
    private ImageView appLogo(int size){
        ImageView v=new ImageView(this);
        // Logo applicatif SR1 FOOT validé : football, statistiques et bouclier.
        v.setImageResource(R.drawable.ic_launcher_logo);
        v.setScaleType(ImageView.ScaleType.FIT_CENTER);
        v.setContentDescription("Logo SR1 FOOT");
        v.setLayoutParams(new LinearLayout.LayoutParams(dp(size),dp(size)));
        return v;
    }
    private View headerContext(){
        LinearLayout chip=row();
        chip.setPadding(dp(8),dp(2),dp(10),dp(2));
        chip.setBackground(background(0xfff4f7fb,0xffdce5ef,9));
        chip.setContentDescription("Choisir le club et l’équipe");
        chip.addView(crest(db.ownClub()),new LinearLayout.LayoutParams(dp(28),dp(30)));
        LinearLayout copy=column();copy.setPadding(dp(8),0,0,0);
        TextView teamLabel=strong(teamName(),13,INK);teamLabel.setPadding(0,0,0,0);copy.addView(teamLabel);
        JSONObject team=db.find("teams",db.teamId());
        TextView clubLabel=text(team==null?"Club à définir":db.clubName(team.optString("clubId")),10,MUTED);clubLabel.setPadding(0,0,0,0);copy.addView(clubLabel);
        chip.addView(copy,new LinearLayout.LayoutParams(0,-2,1));
        chip.addView(icon("arrow",MUTED,17));
        tap(chip,this::chooseContext);
        return chip;
    }
    private String seasonName(){
        JSONObject season=db.find("seasons",db.seasonId());
        return season==null||season.optString("name").isEmpty()?"Saison initiale":season.optString("name");
    }
    private View headerSeason(){
        LinearLayout chip=row();chip.setPadding(dp(9),dp(3),dp(11),dp(3));
        chip.setBackground(background(0xffedf7f0,0xffcfe4d5,9));chip.setContentDescription("Choisir la saison");
        chip.addView(icon("calendar",0xff25894f,20));
        TextView label=strong(seasonName(),12,0xff1d6942);label.setPadding(dp(7),0,dp(8),0);chip.addView(label,new LinearLayout.LayoutParams(0,-2,1));
        chip.addView(icon("arrow",0xff25894f,16));tap(chip,this::seasonDialog);return chip;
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
    private LinearLayout section(String title){return section(body,title);}
    private LinearLayout section(LinearLayout parent,String title){LinearLayout c=card(parent);c.addView(strong(title,18,INK));gap(c,6);return c;}
    /** Compact, unboxed subsection used by the tablet landscape header. */
    private LinearLayout compactSection(LinearLayout parent,String title){
        LinearLayout c=column();
        c.setPadding(dp(5),dp(2),dp(5),dp(2));
        LinearLayout label=row();
        String glyph=title.startsWith("Rencontre")?"calendar":title.startsWith("Schéma")?"pitch":"star";
        int tint=title.startsWith("Encadrement")?0xffd49a16:title.startsWith("Schéma")?0xff25894f:BLUE;
        int tintFill=title.startsWith("Encadrement")?0xfffff4d5:title.startsWith("Schéma")?0xffe6f4eb:0xffeaf1fa;
        label.setPadding(dp(6),dp(3),dp(8),dp(3));
        label.setBackground(background(tintFill,0,7));
        label.addView(icon(glyph,tint,17),new LinearLayout.LayoutParams(dp(20),dp(20)));
        TextView heading=strong(title,12,INK);
        heading.setPadding(dp(5),0,0,0);
        label.addView(heading);
        c.addView(label);
        gap(c,2);
        parent.addView(c,new LinearLayout.LayoutParams(-1,-2));
        return c;
    }
    private void compactButton(Button button){
        button.setTextSize(12);
        button.setMinHeight(dp(40));
        button.setMinimumHeight(dp(40));
        button.setPadding(dp(6),dp(2),dp(6),dp(2));
        ViewGroup.LayoutParams raw=button.getLayoutParams();
        if(raw instanceof LinearLayout.LayoutParams){
            LinearLayout.LayoutParams lp=(LinearLayout.LayoutParams)raw;
            lp.topMargin=dp(2);lp.bottomMargin=dp(2);
            button.setLayoutParams(lp);
        }
    }
    private int windowWidth(){return getResources().getConfiguration().screenWidthDp;}
    private boolean shortWindow(){return getResources().getConfiguration().screenHeightDp<480;}
    private boolean homeInHeader(){return shortWindow()||windowWidth()>=600;}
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
        ImageView brand=appLogo(40);bar.addView(brand);
        TextView word=strong("SR1 FOOT",20,INK);boolean tablet=windowWidth()>=650;
        LinearLayout.LayoutParams wordLp=tablet?new LinearLayout.LayoutParams(dp(150),-2):new LinearLayout.LayoutParams(0,-2,1);
        wordLp.leftMargin=dp(10);bar.addView(word,wordLp);
        if(tablet){
            LinearLayout.LayoutParams contextLp=new LinearLayout.LayoutParams(0,dp(48),1);contextLp.rightMargin=dp(8);bar.addView(headerContext(),contextLp);
            LinearLayout.LayoutParams seasonLp=new LinearLayout.LayoutParams(0,dp(48),1);seasonLp.rightMargin=dp(10);bar.addView(headerSeason(),seasonLp);
        }
        LinearLayout.LayoutParams gear=new LinearLayout.LayoutParams(dp(48),dp(48));gear.leftMargin=dp(10);bar.addView(iconButton("settings","Paramètres et sauvegardes",()->navigate(9)),gear);
        if(shortWindow()){
            bar.setPadding(dp(12),0,dp(12),0);
        }
        if(homeInHeader()&&screen!=0){
            LinearLayout.LayoutParams home=new LinearLayout.LayoutParams(dp(48),dp(48));home.leftMargin=dp(8);
            bar.addView(iconButton("home","Retour à l’accueil",()->navigate(0)),home);
        }
        root.addView(bar,new LinearLayout.LayoutParams(-1,dp(shortWindow()?48:64)));
    }
    private void bottomNavigation(){
        LinearLayout bar=column();bar.setPadding(dp(16),dp(6),dp(16),dp(8));bar.setBackgroundColor(Color.WHITE);
        if(screen==0){TextView local=text("SR1 FOOT · Toutes vos données restent locales",12,MUTED);local.setGravity(Gravity.CENTER);bar.addView(local);}
        else {Button home=button("Retour à l’accueil",()->navigate(0));AppIcon glyph=new AppIcon("home",BLUE);glyph.setBounds(0,0,dp(22),dp(22));home.setCompoundDrawablesRelative(glyph,null,null,null);bar.addView(home);}
        root.addView(bar,new LinearLayout.LayoutParams(-1,-2));
    }
    private void stickyAction(Button action){
        LinearLayout bar=column();bar.setPadding(dp(16),dp(4),dp(16),dp(8));bar.setBackgroundColor(0xfff5f8fc);
        bar.addView(action);root.addView(bar,root.getChildCount()-(homeInHeader()?0:1),new LinearLayout.LayoutParams(-1,-2));
    }
    private void render(){
        if(screen!=8)formationDraft=null;
        clockHandler.removeCallbacks(clockTick);clockText=null;
        if(screen==4)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root=column();root.setBackgroundColor(0xfff5f8fc);
        root.setOnApplyWindowInsetsListener((v,insets)->{root.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        header();ScrollView scroll=new ScrollView(this);bodyScroll=scroll;scroll.setFillViewport(true);scroll.setClipToPadding(false);
        body=column();body.setPadding(dp(16),dp(shortWindow()?6:12),dp(16),dp(16));scroll.addView(body);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));if(!homeInHeader())bottomNavigation();setContentView(root);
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
        GridLayout grid=new GridLayout(this);grid.setColumnCount(windowWidth()>=840?5:windowWidth()>=600?4:2);body.addView(grid,new LinearLayout.LayoutParams(-1,-2));
        String[] labels={"Effectif","Clubs et équipes","Rencontres","Faits de match","Classement","Statistiques","Équipe type","Formation","Bilan de saison","Sauvegardes"};
        String[] glyphs={"users","club","calendar","live","trophy","stats","shirt","pitch","ball","download"};int[] pages={1,2,3,4,5,6,7,8,11,9};
        int[] colors={0xff2368bd,0xff8653b5,0xff167da3,0xffc33b4d,0xffa57513,0xff397561,0xff5655aa,0xff1d845a,0xff64748b,0xff9a3757};
        for(int i=0;i<pages.length;i++){
            final int page=pages[i];LinearLayout tile=column();tile.setGravity(Gravity.CENTER);tile.setMinimumHeight(dp(116));tile.setPadding(dp(8),dp(10),dp(8),dp(10));tile.setBackground(background(Color.WHITE,0xffd5e0ed));tile.setElevation(dp(1));
            FrameLayout bubble=new FrameLayout(this);bubble.setBackground(background((colors[i]&0x00ffffff)|0x18000000,0));ImageView glyph=icon(glyphs[i],colors[i],30);bubble.addView(glyph,new FrameLayout.LayoutParams(dp(30),dp(30),Gravity.CENTER));tile.addView(bubble,new LinearLayout.LayoutParams(dp(48),dp(48)));
            TextView label=strong(labels[i],16,INK);label.setGravity(Gravity.CENTER);label.setMaxLines(2);label.setMinHeight(dp(44));tile.addView(label,new LinearLayout.LayoutParams(-1,-2));
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=0;lp.height=GridLayout.LayoutParams.WRAP_CONTENT;lp.setGravity(Gravity.FILL);lp.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);lp.setMargins(dp(4),dp(4),dp(4),dp(4));grid.addView(tile,lp);tile.setContentDescription(labels[i]);tap(tile,()->navigate(page));
        }
    }
    private void chooseContext(){
        List<JSONObject> teams=new ArrayList<>(db.all("teams"));
        String activeId=db.teamId();
        teams.sort(Comparator.comparing((JSONObject team)->!activeId.equals(team.optString("id")))
            .thenComparing(team->db.clubName(team.optString("clubId")),String.CASE_INSENSITIVE_ORDER)
            .thenComparing(team->team.optString("name"),String.CASE_INSENSITIVE_ORDER));
        int width=Math.min(windowWidth()-24,690);
        int columns=width>=580?4:width>=420?3:2;

        LinearLayout panel=column();panel.setPadding(dp(14),dp(14),dp(14),dp(8));
        panel.setBackgroundColor(0xfff5f8fc);
        LinearLayout title=row();
        FrameLayout emblem=new FrameLayout(this);emblem.setBackground(background(0xffe6eef9,0,9));
        emblem.addView(icon("shirt",BLUE,23),new FrameLayout.LayoutParams(dp(23),dp(23),Gravity.CENTER));
        title.addView(emblem,new LinearLayout.LayoutParams(dp(42),dp(42)));
        LinearLayout headings=column();headings.setPadding(dp(10),0,0,0);
        headings.addView(strong("Changer d’équipe",20,INK));
        headings.addView(text("Choisis l’équipe à gérer",13,MUTED));
        title.addView(headings,new LinearLayout.LayoutParams(0,-2,1));
        panel.addView(title);gap(panel,12);
        if(teams.isEmpty())empty(panel,"Aucune équipe enregistrée. Ajoute une équipe dans Clubs et équipes.");

        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(this).setView(scroll).setNegativeButton("Annuler",null)
            .setPositiveButton("Activer",null).create();
        String[] selected={activeId};
        List<LinearLayout> cards=new ArrayList<>();
        List<TextView> badges=new ArrayList<>();
        LinearLayout line=null;
        for(int i=0;i<teams.size();i++){
            if(i%columns==0){
                line=row();line.setGravity(Gravity.TOP);line.setWeightSum(columns);panel.addView(line,new LinearLayout.LayoutParams(-1,-2));
            }
            JSONObject team=teams.get(i);
            String id=team.optString("id"), name=team.optString("name"),clubId=team.optString("clubId");
            boolean active=activeId.equals(id);
            LinearLayout tile=column();tile.setGravity(Gravity.CENTER_HORIZONTAL);tile.setPadding(dp(6),dp(8),dp(6),dp(6));
            tile.addView(crest(clubId),new LinearLayout.LayoutParams(dp(48),dp(48)));
            TextView label=strong(name,14,INK);label.setGravity(Gravity.CENTER);label.setMaxLines(2);label.setEllipsize(TextUtils.TruncateAt.END);
            tile.addView(label,new LinearLayout.LayoutParams(-1,dp(36)));
            TextView club=text(db.clubName(clubId),11,MUTED);club.setGravity(Gravity.CENTER);club.setSingleLine(true);club.setEllipsize(TextUtils.TruncateAt.END);
            tile.addView(club,new LinearLayout.LayoutParams(-1,dp(18)));
            TextView badge=strong("",11,BLUE);badge.setGravity(Gravity.CENTER);badge.setPadding(dp(6),0,dp(6),0);
            tile.addView(badge,new LinearLayout.LayoutParams(-2,dp(20)));
            tile.setContentDescription(name+", "+db.clubName(clubId)+(active?", équipe active":""));
            cards.add(tile);badges.add(badge);styleTeamChoice(tile,badge,active,false);
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,1);
            size.setMargins(dp(4),dp(4),dp(4),dp(4));line.addView(tile,size);
            tile.setFocusable(true);
            tile.setOnClickListener(v->{
                selected[0]=id;
                for(int index=0;index<cards.size();index++){
                    String option=teams.get(index).optString("id");
                    styleTeamChoice(cards.get(index),badges.get(index),option.equals(activeId),option.equals(id)&&!option.equals(activeId));
                }
                dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(!id.equals(activeId));
            });
        }
        dialog.show();
        Button confirm=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        styleDialogActions(dialog,0xff176c48);confirm.setEnabled(false);
        confirm.setOnClickListener(v->run(()->{
            if(selected[0].equals(activeId))return;
            switchTeam(selected[0],0);dialog.dismiss();announce(teamName()+" est l’équipe active");
        }));
        if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0,10));dialog.getWindow().setLayout(dp(width),-2);}
    }
    private void showStyledDialog(AlertDialog.Builder builder,int primaryColor){
        AlertDialog dialog=builder.show();
        styleDialogActions(dialog,primaryColor);
        if(dialog.getWindow()!=null)dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0,10));
    }
    private void styleDialogActions(AlertDialog dialog,int primaryColor){
        styleDialogButton(dialog.getButton(AlertDialog.BUTTON_POSITIVE),primaryColor);
        styleDialogButton(dialog.getButton(AlertDialog.BUTTON_NEGATIVE),0);
        styleDialogButton(dialog.getButton(AlertDialog.BUTTON_NEUTRAL),0);
    }
    private void styleDialogButton(Button button,int primaryColor){
        if(button==null||button.getVisibility()!=View.VISIBLE)return;
        boolean primary=primaryColor!=0;
        int[] disabled={-android.R.attr.state_enabled};
        int enabledText=primary?Color.WHITE:BLUE;
        int[][] states={disabled,new int[0]};
        ColorStateList colors=new ColorStateList(states,new int[]{0xff657586,enabledText});
        android.graphics.drawable.StateListDrawable surface=new android.graphics.drawable.StateListDrawable();
        surface.addState(disabled,background(0xffedf1f6,0xffe1e7ef,7));
        surface.addState(new int[0],background(primary?primaryColor:0xfff5f8fc,primary?0:0xffd8e2ef,7));
        RippleDrawable touch=new RippleDrawable(ColorStateList.valueOf(primary?0x30ffffff:0x22446699),surface,null);
        button.setBackground(new android.graphics.drawable.InsetDrawable(touch,dp(3),dp(4),dp(3),dp(4)));
        button.setAllCaps(false);button.setTypeface(null,android.graphics.Typeface.BOLD);
        button.setTextColor(colors);button.setTextSize(14);
        button.setMinHeight(dp(48));button.setMinWidth(dp(80));button.setPadding(dp(12),0,dp(12),0);
        if(primaryColor==0xff176c48){
            AppIcon check=new AppIcon("check",Color.WHITE);check.setBounds(0,0,dp(16),dp(16));
            button.setCompoundDrawablesRelative(check,null,null,null);
            button.setCompoundDrawableTintList(colors);button.setCompoundDrawablePadding(dp(7));
        }
    }
    private void styleTeamChoice(LinearLayout tile,TextView badge,boolean active,boolean selected){
        int color=selected?0xff395a82:0xff176c48;
        int fill=selected?0xffedf4fd:active?0xffedf7f0:Color.WHITE;
        int border=selected?0xff395a82:active?0xff92bf9f:0xffdce6ef;
        tile.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22446699),background(fill,border,8),null));
        tile.setSelected(selected||active);
        badge.setText(selected?"Sélectionnée":active?"Active":"");
        badge.setTextColor(color);
        badge.setBackground(selected||active?background(selected?0xffdce9fa:0xffd9eee0,0,4):null);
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
            ImageView cross=icon("medical",Color.WHITE,22);badge.addView(cross,new FrameLayout.LayoutParams(dp(24),dp(24),Gravity.CENTER));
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
        for(JSONObject m:matches)if("played".equals(m.optString("status"))&&!m.isNull("homeScore")&&!m.isNull("awayScore")){
            boolean home=db.ownClub().equals(m.optString("homeClubId"));int a=m.optInt(home?"homeScore":"awayScore"),b=m.optInt(home?"awayScore":"homeScore");
            goals+=a;conceded+=b;if(a>b)wins++;else if(a==b)draws++;else losses++;
        }
        LinearLayout performance=body, schedule=body;
        if(windowWidth()>=650){
            LinearLayout dashboard=row();dashboard.setGravity(Gravity.TOP);body.addView(dashboard);
            performance=column();schedule=column();
            dashboard.addView(performance,new LinearLayout.LayoutParams(0,-2,3));
            LinearLayout.LayoutParams side=new LinearLayout.LayoutParams(0,-2,2);
            side.leftMargin=dp(12);dashboard.addView(schedule,side);
        }
        LinearLayout summary=section(performance,"Résultats de la saison");
        int played=wins+draws+losses;
        summary.addView(text(played+" sur "+matches.size()+" rencontres avec résultat",13,MUTED));
        if(played>0){
            gap(summary,12);
            LinearLayout distribution=row();
            distribution.setBackground(background(0xffedf2f8,0,4));distribution.setClipToOutline(true);
            distribution.setContentDescription(wins+" victoires, "+draws+" nuls, "+losses+" défaites");
            addStatBarSegment(distribution,0xff28835a,wins);
            addStatBarSegment(distribution,0xffaf7b23,draws);
            addStatBarSegment(distribution,0xffb74859,losses);
            summary.addView(distribution,new LinearLayout.LayoutParams(-1,dp(8)));
        }
        LinearLayout outcomes=row();gap(summary,10);
        seasonMetric(outcomes,"Victoires",wins,0xff176c48);
        seasonMetric(outcomes,"Nuls",draws,0xff855019);
        seasonMetric(outcomes,"Défaites",losses,RED);
        summary.addView(outcomes);
        LinearLayout scoring=section(performance,"Buts pour et contre");
        int maximum=Math.max(goals,conceded);
        seasonGoalBar(scoring,"Marqués",goals,maximum,0xff28835a);
        seasonGoalBar(scoring,"Encaissés",conceded,maximum,0xffb74859);
        int difference=goals-conceded;
        TextView goalDifference=strong("Différence de buts  "+(difference>0?"+":"")+difference,13,difference>0?0xff176c48:difference<0?RED:MUTED);
        gap(scoring,10);scoring.addView(goalDifference);

        LinearLayout next=section(schedule,"Prochain match");JSONObject featured=null;
        for(JSONObject m:matches)if(!"played".equals(m.optString("status"))&&m.optString("date","9999").compareTo(LocalDate.now().toString())>=0){featured=m;break;}
        if(featured==null){empty(next,"Aucune rencontre à venir");next.addView(button("Nouvelle rencontre",()->matchForm(null)));}
        else{
            final JSONObject m=featured;next.addView(text(m.optString("date")+" · "+m.optString("time"),13,MUTED));
            matchTeams(next,m);if(!m.optString("venue").isEmpty())next.addView(text(m.optString("venue"),13,MUTED));
            next.addView(primary("Préparer le match","pitch",()->{formationMatch=m.optString("id");navigate(8);}));
        }
        LinearLayout roster=section(schedule,"Mon effectif");List<JSONObject> all=db.roster();
        int injured=0;for(JSONObject player:all)if(db.injured(player))injured++;
        if(all.isEmpty()){empty(roster,"Aucun joueur enregistré.");roster.addView(button("Ajouter un joueur",()->playerForm(null)));}
        else actionRow(roster,"users",all.size()+(all.size()==1?" joueur":" joueurs"),injured==0?"Aucun blessé":injured+(injured==1?" blessé":" blessés"),()->navigate(1));
    }
    private void seasonMetric(LinearLayout parent,String label,int value,int color){
        LinearLayout metric=column();
        metric.addView(strong(String.valueOf(value),24,color));
        metric.addView(text(label,12,MUTED));
        parent.addView(metric,new LinearLayout.LayoutParams(0,-2,1));
    }
    private void seasonGoalBar(LinearLayout parent,String label,int value,int maximum,int color){
        LinearLayout line=row();
        line.addView(text(label,13,MUTED),new LinearLayout.LayoutParams(dp(72),-2));
        LinearLayout bar=row();bar.setBackground(background(0xffedf2f8,0,4));bar.setClipToOutline(true);
        addStatBarSegment(bar,color,value);
        addStatBarSegment(bar,0xffedf2f8,maximum-value);
        line.addView(bar,new LinearLayout.LayoutParams(0,dp(8),1));
        TextView number=strong(String.valueOf(value),14,INK);number.setGravity(Gravity.END|Gravity.CENTER_VERTICAL);
        line.addView(number,new LinearLayout.LayoutParams(dp(38),-2));
        parent.addView(line,new LinearLayout.LayoutParams(-1,dp(32)));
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
        boolean allowHomeExit;
        AlertDialog dialog;
        void dismiss(){if(dialog!=null)dialog.dismiss();}
        void group(String title,String glyph){
            LinearLayout heading=row();heading.setPadding(dp(12),dp(9),dp(12),dp(9));
            heading.setBackground(background(0xffeaf1fa,0xffdce6f3));
            heading.addView(icon(glyph,BLUE,22));
            TextView label=strong(title,15,INK);label.setPadding(dp(10),0,0,0);heading.addView(label);
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(-1,-2);size.setMargins(0,dp(8),0,dp(12));box.addView(heading,size);
        }
        Form(){box.setPadding(dp(20),dp(8),dp(20),dp(16));box.setBackgroundColor(0xfff5f8fc);}
        EditText field(String key,String label,String value,boolean numeric){
            return field(key,label,value,numeric,new EditText(MainActivity.this));
        }
        EditText field(String key,String label,String value,boolean numeric,EditText e){
            TextView caption=strong(label,13,MUTED);box.addView(caption);e.setSingleLine(true);e.setText(value);e.setTextSize(15);e.setTextColor(INK);e.setHintTextColor(MUTED);e.setId(View.generateViewId());caption.setLabelFor(e.getId());e.setHint("À renseigner");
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
            java.util.function.Consumer<String> update=path->{image=path;Bitmap selected=bitmap(path);if(selected!=null)photo.setImageBitmap(selected);};
            LinearLayout media=column();
            media.addView(button(label,()->{photoResult=update;openImagePicker();}));
            if(playerPhoto)media.addView(button("Prendre une photo",()->{photoResult=update;openCamera();}));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.leftMargin=dp(12);line.addView(media,lp);box.addView(line);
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
            if(windowWidth()>=600) arrangeWideFields();
            ScrollView scroll=new ScrollView(MainActivity.this);scroll.addView(box);
            AlertDialog.Builder formDialog=new AlertDialog.Builder(MainActivity.this).setTitle(title).setView(scroll)
                .setNegativeButton("Annuler",null).setPositiveButton("Enregistrer",null);
            if(allowHomeExit)formDialog.setNeutralButton("Accueil",(window,which)->navigate(0));
            dialog=formDialog.create();
            dialog.setOnShowListener(v->{
                styleDialogActions(dialog,0xff176c48);
                Button confirm=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
                confirm.setOnClickListener(w->run(()->{save.run();dialog.dismiss();render();}));
                if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0));dialog.getWindow().setLayout(dp(Math.min(windowWidth()-24,760)),ViewGroup.LayoutParams.WRAP_CONTENT);}
            });dialog.show();
        }
        private boolean compactFieldAt(int index){
            if(index+1>=box.getChildCount()||!(box.getChildAt(index) instanceof TextView))return false;
            View control=box.getChildAt(index+1);
            return control instanceof Spinner||control instanceof EditText&&((EditText)control).getMaxLines()==1;
        }
        private void arrangeWideFields(){
            for(int index=0;index+3<box.getChildCount();index++){
                if(!compactFieldAt(index)||!compactFieldAt(index+2))continue;
                LinearLayout line=row();line.setGravity(Gravity.TOP);
                for(int side=0;side<2;side++){
                    LinearLayout stack=column();
                    for(int item=0;item<2;item++){
                        View child=box.getChildAt(index);box.removeViewAt(index);stack.addView(child);
                    }
                    LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,1);if(side==1)size.leftMargin=dp(12);
                    line.addView(stack,size);
                }
                box.addView(line,index,new LinearLayout.LayoutParams(-1,-2));
            }
        }
    }
    private void openImagePicker(){
        if(android.os.Build.VERSION.SDK_INT>=33){
            Intent picker=new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES);picker.setType("image/*");
            try{startActivityForResult(picker,PHOTO);return;}catch(android.content.ActivityNotFoundException unavailable){/* Fall back to the document picker. */}
        }
        Intent documents=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        documents.setType("image/*");documents.addCategory(Intent.CATEGORY_OPENABLE);
        startActivityForResult(documents,PHOTO);
    }
    private void openCamera()throws IOException{
        File capture=new File(getCacheDir(),"capture-"+UUID.randomUUID()+".jpg");
        Uri target=Uri.parse("content://"+getPackageName()+".capture/"+capture.getName());
        Intent camera=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
        camera.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,target);
        camera.setClipData(android.content.ClipData.newRawUri("Photo",target));
        camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        cameraCapture=capture;
        try{startActivityForResult(camera,CAMERA);}
        catch(android.content.ActivityNotFoundException unavailable){
            cameraCapture=null;photoResult=null;throw new IOException("Aucune application appareil photo disponible.");
        }
    }
    private void finishCameraCapture(int result){
        File capture=cameraCapture;cameraCapture=null;
        java.util.function.Consumer<String> callback=photoResult;photoResult=null;
        if(capture==null)return;
        try{
            if(result!=RESULT_OK||callback==null)return;
            run(()->{
                BitmapFactory.Options options=new BitmapFactory.Options();options.inJustDecodeBounds=true;
                BitmapFactory.decodeFile(capture.getPath(),options);
                require(options.outWidth>0&&options.outHeight>0,"Aucune photo reçue de l’appareil photo.");
                options.inSampleSize=1;
                while(Math.max(options.outWidth,options.outHeight)/options.inSampleSize>1024)options.inSampleSize*=2;
                options.inJustDecodeBounds=false;
                Bitmap photo=BitmapFactory.decodeFile(capture.getPath(),options);
                require(photo!=null,"Photo non reconnue.");
                android.media.ExifInterface exif=new android.media.ExifInterface(capture.getPath());
                int orientation=exif.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION,android.media.ExifInterface.ORIENTATION_NORMAL);
                android.graphics.Matrix transform=new android.graphics.Matrix();
                switch(orientation){
                    case android.media.ExifInterface.ORIENTATION_FLIP_HORIZONTAL: transform.setScale(-1,1);break;
                    case android.media.ExifInterface.ORIENTATION_ROTATE_180: transform.setRotate(180);break;
                    case android.media.ExifInterface.ORIENTATION_FLIP_VERTICAL: transform.setScale(1,-1);break;
                    case android.media.ExifInterface.ORIENTATION_TRANSPOSE: transform.setRotate(90);transform.postScale(-1,1);break;
                    case android.media.ExifInterface.ORIENTATION_ROTATE_90: transform.setRotate(90);break;
                    case android.media.ExifInterface.ORIENTATION_TRANSVERSE: transform.setRotate(270);transform.postScale(-1,1);break;
                    case android.media.ExifInterface.ORIENTATION_ROTATE_270: transform.setRotate(270);break;
                    default: break;
                }
                if(!transform.isIdentity())photo=Bitmap.createBitmap(photo,0,0,photo.getWidth(),photo.getHeight(),transform,true);
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                require(photo.compress(Bitmap.CompressFormat.JPEG,90,bytes),"Impossible de préparer la photo.");
                callback.accept("data:image/jpeg;base64,"+Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP));
            });
        }finally{
            Uri uri=Uri.parse("content://"+getPackageName()+".capture/"+capture.getName());
            revokeUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            capture.delete();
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
        boolean compact=grid==rosterGrid&&getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        int columns=compact?Math.max(1,(windowWidth()-32)/102):Math.max(2,Math.min(6,(windowWidth()-32)/108));
        grid.setColumnCount(columns);
        for(JSONObject p:players){
            boolean injured=db.injured(p);LinearLayout card=column();card.setPadding(dp(5),dp(5),dp(5),dp(5));card.setGravity(Gravity.TOP|Gravity.CENTER_HORIZONTAL);
            card.setBackground(background(injured?0xfffff7f9:Color.WHITE,injured?0xffefc6d0:0xffdfe6ef));card.setClipToOutline(true);
            GridLayout.LayoutParams lp=new GridLayout.LayoutParams();lp.width=compact?dp(96):0;lp.height=GridLayout.LayoutParams.WRAP_CONTENT;
            lp.columnSpec=compact?GridLayout.spec(GridLayout.UNDEFINED):GridLayout.spec(GridLayout.UNDEFINED,1f);
            lp.setMargins(dp(3),dp(3),dp(3),dp(3));grid.addView(card,lp);
            if(compact)card.addView(portrait(p,88),new LinearLayout.LayoutParams(dp(66),dp(88)));
            else card.addView(portrait(p,0));
            TextView name=strong(Store.name(p),compact?12:14,injured?RED:INK);name.setGravity(Gravity.CENTER);name.setSingleLine(true);name.setEllipsize(TextUtils.TruncateAt.END);card.addView(name,new LinearLayout.LayoutParams(-1,dp(compact?20:24)));
            card.addView(positionBadge(p),new LinearLayout.LayoutParams(-1,dp(23)));
            if(!compact){
                TextView state=text(injured?"Blessé":"",11,RED);state.setGravity(Gravity.CENTER);card.addView(state,new LinearLayout.LayoutParams(-1,dp(19)));
            }
            card.setContentDescription(Store.name(p)+", "+p.optString("position")+(injured?", blessé":""));
            tap(card,()->{playerId=p.optString("id");screen=1;profileTab=0;render();});
        }
    }
    private void playerDetails(){
        JSONObject p=db.find("players",playerId);if(p==null){playerId="";players(false);return;}
        LinearLayout back=row();back.addView(iconButton("back","Retour à l’effectif",()->{playerId="";render();}),new LinearLayout.LayoutParams(dp(48),dp(48)));
        TextView title=strong("Fiche joueur",22,INK);LinearLayout.LayoutParams tlp=new LinearLayout.LayoutParams(0,-2,1);tlp.leftMargin=dp(10);back.addView(title,tlp);
        View edit=windowWidth()>=600?button("Modifier",()->playerForm(p)):iconButton("pencil","Modifier la fiche",()->playerForm(p));
        back.addView(edit,new LinearLayout.LayoutParams(windowWidth()>=600?dp(140):dp(48),dp(48)));body.addView(back);gap(body,8);
        LinearLayout hero=card(body),identity=row();hero.setBackground(background(0xfff0f5fc,0xffdbe5f1,10));hero.addView(identity);
        int photoHeight=shortWindow()?88:116;
        identity.addView(portrait(p,photoHeight),new LinearLayout.LayoutParams(dp(photoHeight*3/4),dp(photoHeight)));
        LinearLayout info=column();info.setPadding(dp(14),0,0,0);info.addView(strong(Store.name(p),24,INK));
        info.addView(text(teamName(),13,MUTED));gap(info,6);
        LinearLayout badges=row();info.addView(badges);
        String number=p.optString("number"), position=positionCode(p);
        if(!number.isEmpty())profileChip(badges,"N° "+number,BLUE,0xffe0ebf9);
        if(!position.isEmpty())profileChip(badges,position,roleColor(position),(roleColor(position)&0xffffff)|0x18000000);
        JSONObject availabilityByTeam=p.optJSONObject("availabilityByTeam");
        JSONObject status=availabilityByTeam==null?null:availabilityByTeam.optJSONObject(db.teamId());
        String state=status==null?"available":status.optString("status");
        boolean injured=db.injured(p);
        String statusLabel=injured?"Blessé":"suspended".equals(state)?"Suspendu":"unavailable".equals(state)?"Indisponible":"Disponible";
        int statusColor=injured?RED:"Disponible".equals(statusLabel)?0xff176c48:0xff855019;
        profileChip(badges,statusLabel,statusColor,(statusColor&0xffffff)|0x18000000);
        identity.addView(info,new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout tabs=row();body.addView(tabs);
        for(int i=0;i<2;i++){
            final int tab=i;boolean selected=profileTab==i;
            TextView label=strong(i==0?"Profil":"Statistiques",14,selected?BLUE:MUTED);label.setGravity(Gravity.CENTER);label.setMinHeight(dp(48));
            label.setSelected(selected);label.setBackground(background(selected?0xffe2edfa:Color.WHITE,0xffdce6ef,7));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(6);tabs.addView(label,lp);
            tap(label,()->{profileTab=tab;refreshKeepingScroll();});
        }
        gap(body,8);
        LinearLayout left=body,right=body;
        if(windowWidth()>=650){
            LinearLayout split=row();split.setGravity(Gravity.TOP);body.addView(split,new LinearLayout.LayoutParams(-1,-2));
            left=column();right=column();split.addView(left,new LinearLayout.LayoutParams(0,-2,1));
            LinearLayout.LayoutParams rightSize=new LinearLayout.LayoutParams(0,-2,1);rightSize.leftMargin=dp(12);split.addView(right,rightSize);
        }
        if(profileTab==0){
            LinearLayout details=section(left,"Informations");detailPair(details,"Numéro",number,"Pied fort",p.optString("foot"));
            detailPair(details,"Poste principal",PcReference.POSITIONS.getOrDefault(positionCode(p),positionCode(p)),"Naissance",p.optString("birthDate","—"));JSONArray secondary=p.optJSONArray("secondaryPositions");if(secondary!=null&&secondary.length()>0){StringJoiner positions=new StringJoiner(" · ");for(int i=0;i<secondary.length();i++)positions.add(secondary.optString(i));details.addView(text("Autres postes : "+positions,14,MUTED));}
            if(!p.optString("notes").isEmpty()){gap(details,8);details.addView(text(p.optString("notes"),14,MUTED));}
        }
        Map<String,Integer> stats=db.stats(p);LinearLayout season=section(profileTab==0?right:left,"Cette saison");
        LinearLayout metrics=row();seasonMetric(metrics,"Matchs",stats.getOrDefault("matches",0),BLUE);
        seasonMetric(metrics,"Buts",stats.getOrDefault("goals",0),0xff176c48);
        seasonMetric(metrics,"Passes",stats.getOrDefault("assists",0),0xff633bac);season.addView(metrics);
        if(profileTab==1){
            gap(season,6);
            detailPair(season,"Victoires",""+stats.get("wins"),"Arrêts",""+stats.get("save"));detailPair(season,"Cartons jaunes",""+stats.get("yellowCard"),"Cartons rouges",""+stats.get("redCard"));
            LinearLayout indicators=section(right,"Indicateurs détaillés");boolean present=false;
            for(Map.Entry<String,String> metric:PcReference.METRICS.entrySet()){
                int value=stats.getOrDefault(metric.getKey(),0);if(value==0)continue;present=true;LinearLayout line=row();line.setMinimumHeight(dp(44));line.addView(icon(metric.getKey().equals("injuries")?"medical":metric.getKey().contains("Card")?"card":"stats",metric.getKey().equals("injuries")?RED:BLUE,20));
                TextView label=text(metric.getValue(),14,INK);label.setPadding(dp(10),0,dp(8),0);line.addView(label,new LinearLayout.LayoutParams(0,-2,1));line.addView(strong(metric.getKey().equals("secondsPlayed")?(value/3600)+" h "+String.format(Locale.ROOT,"%02d",(value%3600)/60):String.valueOf(value),16,INK));indicators.addView(line);
            }if(!present)empty(indicators,"Aucun indicateur saisi pour cette saison.");
        }
        if(injured){LinearLayout notice=card(left);notice.setBackground(background(0xffffedf1,0xffefc6d0,8));notice.addView(strong("État actuel : blessé",15,RED));notice.addView(text("Les compositions des anciens matchs sont conservées.",13,RED));}
    }
    private void profileChip(LinearLayout parent,String value,int color,int fill){
        TextView chip=strong(value,11,color);chip.setGravity(Gravity.CENTER);chip.setSingleLine(true);
        chip.setPadding(dp(6),dp(4),dp(6),dp(4));chip.setBackground(background(fill,0,5));
        LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(-2,-2);size.rightMargin=dp(4);parent.addView(chip,size);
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
        f.allowHomeExit=existing==null;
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
        gap(body,8);
        LinearLayout actions=row();
        actions.addView(primary("Nouveau club","plus",()->clubForm(null)),new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout.LayoutParams addTeam=new LinearLayout.LayoutParams(0,-2,1);addTeam.leftMargin=dp(8);
        actions.addView(button("Ajouter une équipe",()->teamForm(null)),addTeam);body.addView(actions);gap(body,12);
        GridLayout grid=new GridLayout(this);
        grid.setColumnCount(Math.max(2,Math.min(7,(windowWidth()-32)/140)));
        body.addView(grid,new LinearLayout.LayoutParams(-1,-2));
        Map<String,List<JSONObject>> byClub=new HashMap<>();
        for(JSONObject team:db.all("teams"))byClub.computeIfAbsent(team.optString("clubId"),key->new ArrayList<>()).add(team);
        boolean found=false;
        for(JSONObject club:db.all("clubs")){
            List<JSONObject> teams=byClub.getOrDefault(club.optString("id"),Collections.emptyList());
            if(opponentMode&&!teams.isEmpty()||!opponentMode&&teams.isEmpty())continue;found=true;
            LinearLayout tile=column();tile.setGravity(Gravity.CENTER_HORIZONTAL);tile.setPadding(dp(8),dp(10),dp(8),dp(8));
            tile.setBackground(background(Color.WHITE,0xffdfe6ef));
            tile.addView(crest(club.optString("id")),new LinearLayout.LayoutParams(dp(58),dp(58)));
            TextView title=strong(club.optString("name"),14,INK);title.setGravity(Gravity.CENTER);title.setMaxLines(2);title.setEllipsize(TextUtils.TruncateAt.END);
            tile.addView(title,new LinearLayout.LayoutParams(-1,dp(42)));
            String subtitle=teams.isEmpty()?club.optString("city"):teams.size()+(teams.size()==1?" équipe":" équipes");
            TextView detail=text(subtitle,12,MUTED);detail.setSingleLine(true);detail.setEllipsize(TextUtils.TruncateAt.END);detail.setGravity(Gravity.CENTER);
            tile.addView(detail,new LinearLayout.LayoutParams(-1,dp(20)));
            GridLayout.LayoutParams size=new GridLayout.LayoutParams();size.width=0;size.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);
            size.setMargins(dp(4),dp(4),dp(4),dp(4));grid.addView(tile,size);
            tile.setContentDescription(club.optString("name")+", "+subtitle);
            tap(tile,()->clubOverview(club,teams));
        }if(!found){LinearLayout c=card(body);empty(c,opponentMode?"Aucun club adverse enregistré.":"Créez un club et son équipe pour commencer.");}
    }
    private void clubOverview(JSONObject club,List<JSONObject> teams){
        if(teams.isEmpty()){clubForm(club);return;}
        LinearLayout panel=column();
        panel.setPadding(dp(16),dp(14),dp(16),dp(6));
        panel.setBackgroundColor(0xfff5f8fc);
        LinearLayout hero=row();
        hero.setPadding(dp(12),dp(10),dp(12),dp(10));
        hero.setBackground(background(Color.WHITE,0xffdfe6ef));
        hero.addView(crest(club.optString("id")),new LinearLayout.LayoutParams(dp(54),dp(54)));
        LinearLayout heading=column();heading.setPadding(dp(12),0,0,0);
        heading.addView(strong(club.optString("name"),20,INK));
        heading.addView(text(teams.size()+(teams.size()==1?" équipe":" équipes")+" · Choisir l’équipe à gérer",13,MUTED));
        hero.addView(heading,new LinearLayout.LayoutParams(0,-2,1));
        panel.addView(hero);gap(panel,8);

        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(this).setView(scroll)
            .setNeutralButton("Modifier le club",(window,which)->clubForm(club))
            .setNegativeButton("Fermer",null).create();
        GridLayout grid=new GridLayout(this);
        grid.setColumnCount(windowWidth()>=650&&teams.size()>1?2:1);
        panel.addView(grid,new LinearLayout.LayoutParams(-1,-2));
        List<JSONObject> ordered=new ArrayList<>(teams);
        ordered.sort(Comparator.comparing(team->!db.teamId().equals(team.optString("id"))));
        for(JSONObject team:ordered){
            String id=team.optString("id"), name=team.optString("name");
            boolean active=db.teamId().equals(id);
            LinearLayout tile=column();tile.setPadding(dp(10),dp(10),dp(10),dp(8));
            tile.setBackground(background(active?0xffeaf6ed:Color.WHITE,active?0xff78ad8a:0xffdfe6ef));
            LinearLayout title=row();
            TextView teamName=strong(name,16,INK);teamName.setMaxLines(2);teamName.setEllipsize(TextUtils.TruncateAt.END);
            title.addView(teamName,new LinearLayout.LayoutParams(0,-2,1));
            if(active){
                TextView badge=strong("Active",12,0xff176c48);
                badge.setPadding(dp(8),dp(4),dp(8),dp(4));
                badge.setBackground(background(0xffd5ecdd,0));title.addView(badge);
            }
            tile.addView(title);
            List<String> info=new ArrayList<>();
            if(!team.optString("category").isEmpty())info.add(team.optString("category"));
            if(!team.optString("level").isEmpty())info.add(team.optString("level"));
            if(!team.optString("format").isEmpty())info.add("Football à "+team.optString("format"));
            if(!info.isEmpty())tile.addView(text(String.join(" · ",info),13,MUTED));
            LinearLayout actions=row();
            Button main=active?button("Voir l’effectif",()->{dialog.dismiss();navigate(1);}):
                primary("Activer","users",()->{switchTeam(id,2);dialog.dismiss();announce(name+" est l’équipe active");});
            if(!active)main.setContentDescription("Activer "+name);
            actions.addView(main,new LinearLayout.LayoutParams(0,-2,1));
            LinearLayout.LayoutParams details=new LinearLayout.LayoutParams(dp(48),dp(48));details.leftMargin=dp(6);
            View openDetails=iconButton("users","Fiche de "+name,()->{dialog.dismiss();teamDetails(team);});
            openDetails.setTooltipText("Fiche équipe");actions.addView(openDetails,details);tile.addView(actions);
            GridLayout.LayoutParams size=new GridLayout.LayoutParams();
            size.width=0;size.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);
            size.setMargins(dp(4),dp(4),dp(4),dp(4));grid.addView(tile,size);
        }
        dialog.show();
        styleDialogActions(dialog,0);
        if(dialog.getWindow()!=null){
            dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0));
            dialog.getWindow().setLayout(dp(Math.min(windowWidth()-24,720)),ViewGroup.LayoutParams.WRAP_CONTENT);
        }
    }
    private void switchTeam(String id,int destination)throws Exception{
        db.setting("activeTeamId",id);selectedMatch="";formationMatch="";livePlayerId="";playerId="";rosterQuery="";screen=destination;render();
    }
    private void teamDetails(JSONObject team){
        Form details=new Form();LinearLayout info=details.box;info.addView(strong(team.optString("name"),22,INK));info.addView(text(db.clubName(team.optString("clubId")),15,MUTED));
        detailPair(info,"Catégorie",team.optString("category"),"Format",team.optString("format"));
        info.addView(primary(db.teamId().equals(team.optString("id"))?"Voir l’effectif":"Utiliser cette équipe","users",()->switchTeam(team.optString("id"),1)));
        info.addView(button("Modifier l’équipe",()->teamForm(team)));
        ScrollView scroll=new ScrollView(this);scroll.addView(info);AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Fiche équipe").setView(scroll).setNegativeButton("Fermer",null).create();dialog.show();styleDialogActions(dialog,0);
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
    private static final String[] COMPETITIONS={"Championnat","Coupe de France","Ligue des champions","Ligue Europa","Ligue Conférence","Amicale","Tournoi"};
    private static String competitionName(String value){
        String name=value.trim();
        if(name.matches("(?i)(?:UEFA )?Europa League"))return "Ligue Europa";
        if(name.matches("(?i)(?:UEFA )?Champions League"))return "Ligue des champions";
        if(name.equalsIgnoreCase("Coupe"))return "Coupe";
        for(String competition:COMPETITIONS)if(competition.equalsIgnoreCase(name))return competition;
        return name;
    }
    private static String competitionLabel(String name){
        return name.isEmpty()?"Compétition à renseigner":"Coupe".equals(name)?"Coupe à préciser":name;
    }
    private TextView competitionBadge(String name){
        String symbol;int ink,tint;
        switch(name){
            case "Coupe de France":symbol="🇫🇷";ink=0xff293d70;tint=0xfff0f3fb;break;
            case "Ligue des champions":symbol="✦";ink=0xff25438a;tint=0xffeaf0ff;break;
            case "Ligue Europa":symbol="◆";ink=0xff8b4515;tint=0xfffff1df;break;
            case "Ligue Conférence":symbol="▲";ink=0xff156457;tint=0xffe5f6f3;break;
            case "Championnat":symbol="▤";ink=0xff28764d;tint=0xffeaf7ef;break;
            case "Amicale":symbol="⚽";ink=0xff28699c;tint=0xffeaf5ff;break;
            case "Tournoi":symbol="🎖";ink=0xff684bb0;tint=0xfff2edff;break;
            case "Coupe":symbol="🏆";ink=0xff956313;tint=0xfffff4da;break;
            default:symbol="◇";ink=MUTED;tint=0xffedf1f6;
        }
        String label=competitionLabel(name);
        TextView badge=strong(symbol+"  "+label,12,ink);
        badge.setContentDescription(label);
        badge.setPadding(dp(8),dp(4),dp(8),dp(4));
        badge.setBackground(background(tint,0,9));
        return badge;
    }
    private void competitionField(Form form,String value){
        Set<String> names=new LinkedHashSet<>(Arrays.asList(COMPETITIONS));
        for(JSONObject match:db.teamRecords("matches")){
            String name=competitionName(match.optString("competition"));
            if(!name.isEmpty()&&!"Coupe".equals(name))names.add(name);
        }
        AutoCompleteTextView input=new AutoCompleteTextView(this);
        form.field("competition","Nom de la compétition",competitionName(value),false,input);
        input.setHint("Ex. Coupe de France");
        input.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_dropdown_item_1line,new ArrayList<>(names)));
        input.setThreshold(1);
        input.setOnClickListener(v->input.showDropDown());
    }
    private void matches(){
        LinearLayout filters=row();String[] labels={"Tous","À venir","Joués"};body.addView(filters);
        for(int i=0;i<3;i++){final int index=i;TextView chip=strong(labels[i],14,calendarFilter==i?BLUE:MUTED);chip.setMinHeight(dp(48));chip.setGravity(Gravity.CENTER);chip.setBackground(background(calendarFilter==i?0xffdcecff:Color.WHITE,0xffdfe6ef));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);if(i>0)lp.leftMargin=dp(6);filters.addView(chip,lp);tap(chip,()->{calendarFilter=index;render();});}
        body.addView(primary("Nouvelle rencontre","plus",()->matchForm(null)));gap(body,12);
        List<JSONObject> list=db.teamRecords("matches");list.sort((a,b)->{
            boolean aUpcoming=!"played".equals(a.optString("status")), bUpcoming=!"played".equals(b.optString("status"));
            if(aUpcoming!=bUpcoming)return aUpcoming?-1:1;
            String ad=a.optString("date","9999-12-31")+"T"+a.optString("time","23:59"), bd=b.optString("date","9999-12-31")+"T"+b.optString("time","23:59");
            return aUpcoming?ad.compareTo(bd):bd.compareTo(ad);
        });int count=0;
        for(JSONObject match:list){
            boolean played="played".equals(match.optString("status"));if(calendarFilter==1&&played||calendarFilter==2&&!played)continue;count++;
            boolean wide=windowWidth()>=650;
            LinearLayout entry=row();entry.setPadding(dp(wide?8:4),0,dp(4),0);
            LinearLayout fixture=column();
            fixture.setBackground(background(Color.WHITE,0xffe6ebf2,8));
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(-1,-2);size.bottomMargin=dp(4);body.addView(fixture,size);
            fixture.addView(entry,new LinearLayout.LayoutParams(-1,dp(48)));
            String competition=competitionName(match.optString("competition"));
            LinearLayout.LayoutParams badgeSize=new LinearLayout.LayoutParams(-2,-2);
            badgeSize.setMargins(dp(8),0,dp(8),dp(6));
            fixture.addView(competitionBadge(competition),badgeSize);
            String date=match.optString("date");
            try{date=LocalDate.parse(date).format(java.time.format.DateTimeFormatter.ofPattern(wide?"dd/MM/yyyy":"dd/MM"));}catch(java.time.format.DateTimeParseException ignored){}
            TextView dateCell=text(date,13,MUTED);dateCell.setSingleLine(true);dateCell.setEllipsize(TextUtils.TruncateAt.END);
            entry.addView(dateCell,new LinearLayout.LayoutParams(dp(wide?82:36),-2));
            String result=match.isNull("homeScore")||match.isNull("awayScore")?"–":match.optInt("homeScore")+"–"+match.optInt("awayScore");
            for(String side:new String[]{"home","away"}){
                boolean home=side.equals("home");
                String clubId=match.optString(side+"ClubId");
                LinearLayout team=row();
                if(wide&&!home)team.addView(crest(clubId),new LinearLayout.LayoutParams(dp(24),dp(28)));
                JSONObject clubRecord=db.find("clubs",clubId);
                String abbreviation=clubRecord==null?"":clubRecord.optString("shortName");
                TextView club=strong(!wide&&!abbreviation.isEmpty()?abbreviation:db.clubName(clubId),wide?16:12,INK);club.setSingleLine(true);club.setEllipsize(TextUtils.TruncateAt.END);
                club.setGravity(Gravity.CENTER_VERTICAL|(home?Gravity.END:Gravity.START));
                club.setPadding(dp(6),0,dp(6),0);
                team.addView(club,new LinearLayout.LayoutParams(0,-2,1));
                if(wide&&home)team.addView(crest(clubId),new LinearLayout.LayoutParams(dp(24),dp(28)));
                team.setPadding(home?0:dp(6),0,home?dp(6):0,0);
                entry.addView(team,new LinearLayout.LayoutParams(0,-2,1));
                if(home){
                    TextView score=strong(result,18,BLUE);score.setGravity(Gravity.CENTER);
                    score.setPadding(dp(5),dp(4),dp(5),dp(4));score.setBackground(background(0xffedf3fa,0,5));
                    score.setSingleLine(true);
                    entry.addView(score,new LinearLayout.LayoutParams(dp(wide?64:40),-2));
                }
            }
            String id=match.optString("id");
            boolean fullActions=windowWidth()>=760;
            entry.addView(matchRowAction("live","Faits de match","Faits",fullActions,0xff176c48,0xffe6f5eb,0xffb9dcc7,()->{selectedMatch=id;navigate(4);}));
            entry.addView(matchRowAction("pitch","Composition","Compo",fullActions,0xff59429b,0xfff0ebfb,0xffd9cdef,()->{formationMatch=id;navigate(8);}));
            entry.addView(matchRowAction("pencil","Modifier","Modifier",fullActions,0xff855019,0xfffff3e2,0xffedd5b3,()->matchForm(match)));
            entry.setContentDescription(match.optString("date")+", "+matchName(match)+", "+(played?"match joué":"match à venir")+", "+result);
            tap(fixture,()->matchOverview(match));
        }if(count==0){LinearLayout c=card(body);empty(c,"Aucune rencontre dans ce filtre.");}
    }
    private View matchRowAction(String glyph,String label,String shortLabel,boolean wide,int ink,int tint,int border,Action action){
        FrameLayout control=new FrameLayout(this);
        control.setLayoutParams(new LinearLayout.LayoutParams(dp(wide?108:48),dp(48)));
        control.setPadding(dp(wide?3:2),dp(5),dp(wide?3:2),dp(5));
        control.setContentDescription(label);
        LinearLayout chip=wide?row():column();
        chip.setGravity(Gravity.CENTER);
        chip.setBackground(new RippleDrawable(ColorStateList.valueOf((ink&0xffffff)|0x26000000),background(tint,0x99000000|(border&0xffffff),6),null));
        chip.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        ImageView symbol=icon(glyph,ink,16);
        chip.addView(symbol,new LinearLayout.LayoutParams(dp(16),dp(16)));
        TextView caption=strong(wide?label:shortLabel,wide?11:9,ink);
        caption.setGravity(Gravity.CENTER);caption.setSingleLine(true);
        if(wide)caption.setPadding(dp(5),0,0,0);
        chip.addView(caption,new LinearLayout.LayoutParams(-2,-2));
        control.addView(chip,new FrameLayout.LayoutParams(-1,-1));
        control.setTooltipText(label);
        control.setOnClickListener(v->{chip.setPressed(true);chip.postDelayed(()->chip.setPressed(false),120);run(action);});
        control.setFocusable(true);
        return control;
    }
    private void matchOverview(JSONObject match){
        String metadata=match.optString("date")+" · "+match.optString("time")+" · "+competitionLabel(competitionName(match.optString("competition")));
        if(!match.optString("venue").isEmpty())metadata+="\n"+match.optString("venue");
        showStyledDialog(new AlertDialog.Builder(this).setTitle(matchName(match)).setMessage(metadata)
            .setPositiveButton("Faits de match",(dialog,which)->{selectedMatch=match.optString("id");navigate(4);})
            .setNeutralButton("Composition",(dialog,which)->{formationMatch=match.optString("id");navigate(8);})
            .setNegativeButton("Modifier",(dialog,which)->matchForm(match)),BLUE);
    }
    private void matchForm(JSONObject existing){
        if(db.teamId().isEmpty()||db.all("clubs").size()<2){run(()->{throw new IOException("Crée une équipe et au moins deux clubs pour préparer une rencontre.");});return;}
        JSONObject m=existing==null?Store.object("id",Store.id(),"teamId",db.teamId(),"seasonId",db.seasonId()):Store.cloneObject(existing);Form f=new Form();f.group("Les deux équipes","club");f.records("homeClubId","Club domicile",db.all("clubs"),m.optString("homeClubId",db.ownClub()),false);f.records("awayClubId","Club visiteur",db.all("clubs"),m.optString("awayClubId"),false);f.group("Rendez-vous","calendar");f.field("date","Date",m.optString("date",LocalDate.now().toString()),false);f.field("time","Horaire",m.optString("time","20:00"),false);competitionField(f,m.optString("competition","Amicale"));f.pick("status","État",Arrays.asList("À venir","Match joué"),Arrays.asList("planned","played"),m.optString("status","planned"));f.field("venue","Lieu",m.optString("venue"),false);f.group("Résultat","ball");f.box.addView(text("Laissez les deux scores vides avant le match.",13,MUTED));f.pair("homeScore","Domicile",m.isNull("homeScore")?"":m.optString("homeScore"),true,"awayScore","Visiteur",m.isNull("awayScore")?"":m.optString("awayScore"),true);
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
    private List<JSONObject> formationMatches(){
        List<JSONObject> list=db.teamRecords("matches");
        list.sort(Comparator.comparingInt((JSONObject m)->"played".equals(m.optString("status"))?1:0)
            .thenComparing(m->m.optString("date")));
        return list;
    }
    /** Compact match identity shown in the tablet header; selection is made in a visual dialog. */
    private JSONObject tabletMatchSummary(LinearLayout target,boolean formation){
        List<JSONObject> list=formationMatches();
        if(list.isEmpty()){empty(target,"Créez d’abord une rencontre dans le calendrier.");return null;}
        String id=formation?formationMatch:selectedMatch;int chosen=0;
        for(int i=0;i<list.size();i++)if(list.get(i).optString("id").equals(id))chosen=i;
        JSONObject selected=list.get(chosen);
        if(formation)formationMatch=selected.optString("id");else selectedMatch=selected.optString("id");
        LinearLayout card=row();card.setGravity(Gravity.CENTER_VERTICAL);card.setPadding(dp(10),dp(6),dp(10),dp(6));
        card.setBackground(background(Color.WHITE,0xffdce5ef,9));
        LinearLayout home=column();home.setGravity(Gravity.CENTER);home.addView(crest(selected.optString("homeClubId")),new LinearLayout.LayoutParams(dp(28),dp(30)));
        TextView homeName=strong(db.clubName(selected.optString("homeClubId")),10,INK);homeName.setGravity(Gravity.CENTER);homeName.setMaxLines(1);homeName.setEllipsize(TextUtils.TruncateAt.END);home.addView(homeName,new LinearLayout.LayoutParams(dp(100),-2));
        card.addView(home,new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout middle=column();middle.setGravity(Gravity.CENTER);
        TextView state=text("played".equals(selected.optString("status"))?"Joué":"À venir",10,MUTED);state.setGravity(Gravity.CENTER);middle.addView(state);
        TextView result=strong(score(selected),16,INK);result.setGravity(Gravity.CENTER);middle.addView(result);
        card.addView(middle,new LinearLayout.LayoutParams(dp(72),-2));
        LinearLayout away=column();away.setGravity(Gravity.CENTER);away.addView(crest(selected.optString("awayClubId")),new LinearLayout.LayoutParams(dp(28),dp(30)));
        TextView awayName=strong(db.clubName(selected.optString("awayClubId")),10,INK);awayName.setGravity(Gravity.CENTER);awayName.setMaxLines(1);awayName.setEllipsize(TextUtils.TruncateAt.END);away.addView(awayName,new LinearLayout.LayoutParams(dp(100),-2));
        card.addView(away,new LinearLayout.LayoutParams(0,-2,1));
        card.setContentDescription("Rencontre "+matchName(selected)+". Appuyer pour changer");
        tap(card,()->showTabletMatchChooser(formation));
        target.addView(card,new LinearLayout.LayoutParams(-1,-2));
        return selected;
    }
    private void showTabletMatchChooser(boolean formation){
        List<JSONObject> list=formationMatches();
        LinearLayout panel=column();panel.setPadding(dp(10),dp(6),dp(10),dp(6));
        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Choisir la rencontre").setView(scroll).setNegativeButton("Annuler",null).create();
        for(JSONObject match:list){
            LinearLayout item=column();item.setPadding(dp(8),dp(7),dp(8),dp(7));
            item.setBackground(background(Color.WHITE,0xffdce5ef,8));
            LinearLayout matchLine=row();matchLine.setGravity(Gravity.CENTER_VERTICAL);item.addView(matchLine,new LinearLayout.LayoutParams(-1,-2));
            LinearLayout.LayoutParams homeLogoLp=new LinearLayout.LayoutParams(dp(38),dp(40));homeLogoLp.rightMargin=dp(10);matchLine.addView(crest(match.optString("homeClubId")),homeLogoLp);
            TextView homeClub=strong(db.clubName(match.optString("homeClubId")),14,INK);homeClub.setGravity(Gravity.CENTER_VERTICAL|Gravity.START);homeClub.setMaxLines(1);homeClub.setEllipsize(TextUtils.TruncateAt.END);LinearLayout.LayoutParams homeNameLp=new LinearLayout.LayoutParams(0,dp(40),1);homeNameLp.rightMargin=dp(10);matchLine.addView(homeClub,homeNameLp);
            TextView matchScore=strong(score(match),18,INK);matchScore.setGravity(Gravity.CENTER);matchLine.addView(matchScore,new LinearLayout.LayoutParams(dp(78),dp(40)));
            TextView awayClub=strong(db.clubName(match.optString("awayClubId")),14,INK);awayClub.setGravity(Gravity.CENTER_VERTICAL|Gravity.END);awayClub.setMaxLines(1);awayClub.setEllipsize(TextUtils.TruncateAt.END);LinearLayout.LayoutParams awayNameLp=new LinearLayout.LayoutParams(0,dp(40),1);awayNameLp.leftMargin=dp(10);matchLine.addView(awayClub,awayNameLp);
            LinearLayout.LayoutParams awayLogoLp=new LinearLayout.LayoutParams(dp(38),dp(40));awayLogoLp.leftMargin=dp(10);matchLine.addView(crest(match.optString("awayClubId")),awayLogoLp);
            TextView matchMeta=text(("played".equals(match.optString("status"))?"Joué":"À venir")+" · "+match.optString("date")+" · "+competitionLabel(competitionName(match.optString("competition"))),10,MUTED);matchMeta.setGravity(Gravity.CENTER);item.addView(matchMeta,new LinearLayout.LayoutParams(-1,-2));
            tap(item,()->{if(formation)formationMatch=match.optString("id");else{selectedMatch=match.optString("id");livePlayerId="";}dialog.dismiss();render();});
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.bottomMargin=dp(6);panel.addView(item,lp);
        }
        dialog.show();styleDialogActions(dialog,BLUE);
        if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0,10));dialog.getWindow().setLayout(dp(Math.min(windowWidth()-24,760)),-2);}
    }
    private View tacticalPreview(String system){
        FrameLayout pitch=new FrameLayout(this);
        pitch.setClipToOutline(true);
        ImageView artwork=new ImageView(this);artwork.setImageResource(R.drawable.tactical_pitch_bg);artwork.setScaleType(ImageView.ScaleType.CENTER_CROP);
        pitch.addView(artwork,new FrameLayout.LayoutParams(-1,-1));
        float[][] coordinates=TacticalLayout.previewCoordinates(system);
        String[] previewRoles=ROLES[TacticalLayout.index(system)];
        List<View> markers=new ArrayList<>();
        for(int slot=0;slot<coordinates.length;slot++){
            int markerColor="G".equals(positionCategory(previewRoles[slot]))?0xffffdf21:0xffff5a1f;
            View marker=new View(this);marker.setBackground(background(markerColor,0,14));marker.setElevation(dp(1));
            markers.add(marker);pitch.addView(marker,new FrameLayout.LayoutParams(dp(32),dp(29)));
        }
        pitch.post(()->{for(int i=0;i<markers.size();i++){View marker=markers.get(i);float[] point=coordinates[i];FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)marker.getLayoutParams();int size=Math.max(dp(12),Math.min(dp(18),pitch.getWidth()/13));lp.width=size;lp.height=size;lp.leftMargin=Math.round(pitch.getWidth()*point[0]/100f-size/2f);lp.topMargin=Math.round(pitch.getHeight()*point[1]/100f-size/2f);marker.setLayoutParams(lp);}});
        // Format portrait : le terrain reste lisible dans chaque vignette et n'est pas recadré.
        pitch.setLayoutParams(new LinearLayout.LayoutParams(-1,dp(210)));
        return pitch;
    }
    private void showTacticalChooser(String current,java.util.function.Consumer<String> selected){
        LinearLayout panel=column();panel.setPadding(dp(10),dp(4),dp(10),dp(8));
        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Choisir le schéma tactique").setView(scroll).setNegativeButton("Annuler",null).create();
        int columns=windowWidth()>=900?4:windowWidth()>=650?3:2;LinearLayout line=null;
        for(int i=0;i<SYSTEMS.length;i++){
            if(i%columns==0){line=row();line.setWeightSum(columns);panel.addView(line,new LinearLayout.LayoutParams(-1,-2));}
            String system=SYSTEMS[i];LinearLayout item=column();item.setGravity(Gravity.CENTER_HORIZONTAL);item.setPadding(dp(6),dp(6),dp(6),dp(6));
            item.setBackground(background(system.equals(current)?0xffe9f4ed:Color.WHITE,system.equals(current)?0xff68a77d:0xffdce5ef,9));
            TextView name=strong(system,13,INK);name.setGravity(Gravity.CENTER);name.setPadding(0,dp(1),0,dp(5));item.addView(name);
            item.addView(tacticalPreview(system));
            tap(item,()->{selected.accept(system);dialog.dismiss();});
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.setMargins(dp(4),dp(4),dp(4),dp(4));line.addView(item,lp);
        }
        dialog.show();styleDialogActions(dialog,0);
        if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0,10));dialog.getWindow().setLayout(dp(Math.min(windowWidth()-24,820)),-2);}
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
        JSONObject formation=null;
        for(JSONObject f:db.teamRecords("formations"))if(match.optString("id").equals(f.optString("matchId"))){formation=f;break;}
        if(formation!=null){
            for(String id:lineup(formation))if(db.find("players",id)!=null&&!starters.contains(id))starters.add(id);
            JSONArray ids=formation.optJSONArray("benchIds");
            if(ids!=null)for(int i=0;i<ids.length();i++){
                String id=ids.optString(i);
                if(db.find("players",id)!=null&&!starters.contains(id)&&!bench.contains(id))bench.add(id);
            }
        }else{
            JSONArray participants=match.optJSONArray("participantIds");
            Set<String> seen=new HashSet<>();
            if(participants!=null)for(int i=0;i<participants.length();i++){
                String id=participants.optString(i);
                if(db.find("players",id)!=null&&seen.add(id))(starters.size()<11?starters:bench).add(id);
            }
        }
        Store.put(result,"starters",new JSONArray(starters));Store.put(result,"bench",new JSONArray(bench));return result;
    }
    private Set<String> onPitch(JSONObject match){
        Set<String> active=new LinkedHashSet<>();JSONArray starters=lineupFor(match).optJSONArray("starters");if(starters!=null)for(int i=0;i<starters.length();i++)active.add(starters.optString(i));
        List<JSONObject> events=new ArrayList<>(db.events(match));events.sort(Comparator.comparingLong(e->e.has("elapsedSeconds")?e.optLong("elapsedSeconds"):(e.optInt("minute")+e.optInt("added"))*60L));
        for(JSONObject e:events)if(db.ownClub().equals(e.optString("clubId"))){String type=e.optString("type"),id=e.optString("playerId");if(type.equals("substitution")){active.remove(e.optString("relatedPlayerId"));active.add(id);}else if(type.equals("playerEnter"))active.add(id);else if(type.equals("playerExit"))active.remove(id);}
        return active;
    }
    private List<JSONObject> livePlayers(JSONObject match){
        List<JSONObject> result=new ArrayList<>();Set<String> ids=new LinkedHashSet<>();JSONObject lineup=lineupFor(match);
        for(String key:new String[]{"starters","bench"}){JSONArray players=lineup.optJSONArray(key);if(players!=null)for(int i=0;i<players.length();i++){String id=players.optString(i);JSONObject p=db.find("players",id);if(p!=null&&ids.add(id))result.add(p);}}
        return result.isEmpty()&&!match.optBoolean("liveStarted")?db.roster():result;
    }
    private void clockCommand(JSONObject match,String command)throws Exception{
        JSONObject copy=Store.cloneObject(match),clock=Store.cloneObject(matchClock(match));long now=System.currentTimeMillis(),elapsed=elapsed(match);String phase=clock.optString("phase","first");
        require(!"played".equals(copy.optString("status")),"Ce match est terminé : utilisez la chronologie pour corriger ses faits.");
        if(command.equals("toggle")){
            JSONObject lineup=lineupFor(match);require(lineup.optJSONArray("starters").length()>0,"Préparez les titulaires dans Formation avant le coup d’envoi.");
            require(!phase.equals("ended"),"Le chronomètre est terminé.");
            if(!clock.isNull("startedAt")){Store.put(clock,"elapsedSeconds",elapsed);Store.put(clock,"startedAt",JSONObject.NULL);}
            else {Store.put(clock,"startedAt",now);if(phase.equals("break"))Store.put(clock,"phase","second");}
            Store.put(copy,"liveLineup",lineup);
            if(!copy.optBoolean("liveStarted")){
                LinkedHashSet<String> ids=new LinkedHashSet<>();for(String key:new String[]{"starters","bench"}){JSONArray list=lineup.optJSONArray(key);if(list!=null)for(int i=0;i<list.length();i++)ids.add(list.optString(i));}Store.put(copy,"participantIds",new JSONArray(ids));
            }
            Store.put(copy,"liveStarted",true);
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
        LinearLayout selection=card(body),matchLine=row();
        selection.addView(matchLine,new LinearLayout.LayoutParams(-1,-2));
        LinearLayout fixture=column();
        matchLine.addView(fixture,new LinearLayout.LayoutParams(0,-2,1));
        JSONObject m=matchPicker(fixture,false);if(m==null)return;
        fixture.getChildAt(0).setLayoutParams(new LinearLayout.LayoutParams(-1,dp(48)));
        String result=m.isNull("homeScore")||m.isNull("awayScore")?"–":m.optInt("homeScore")+" – "+m.optInt("awayScore");
        TextView score=strong(result,19,BLUE);score.setGravity(Gravity.CENTER);score.setSingleLine(true);
        score.setPadding(dp(10),0,dp(10),0);score.setContentDescription("Score "+result);
        score.setBackground(background(0xffeaf1fa,0,6));
        LinearLayout.LayoutParams scoreSize=new LinearLayout.LayoutParams(-2,dp(44));scoreSize.leftMargin=dp(8);
        matchLine.addView(score,scoreSize);
        boolean played="played".equals(m.optString("status"));JSONObject clock=matchClock(m);if(played)getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        boolean finished=played||"ended".equals(clock.optString("phase"));
        if(finished){
            TextView finalClock=strong("90:00 · Terminé",19,RED);
            finalClock.setPadding(0,dp(6),0,0);
            selection.addView(finalClock);
        }else{
            LinearLayout commands=row();commands.setPadding(0,dp(5),0,0);
            clockText=strong(clockLabel(m),22,0xff176c48);clockText.setGravity(Gravity.CENTER);commands.addView(clockText,new LinearLayout.LayoutParams(dp(64),dp(48)));String phase=clock.optString("phase","first");
            clockText.setTooltipText(phase.equals("second")?"Seconde mi-temps":phase.equals("break")?"Mi-temps":phase.equals("ended")?"Terminé":"Première mi-temps");
            Button toggle=primary(!clock.isNull("startedAt")?"Pause":m.optBoolean("liveStarted")?"Reprendre":"Début","clock",()->clockCommand(m,"toggle"));
            commands.addView(toggle,new LinearLayout.LayoutParams(0,dp(48),1));
            View half=iconButton("clock","Mi-temps",()->clockCommand(m,"half"));half.setTooltipText("Mi-temps");
            View formation=iconButton("pitch","Composition",()->{formationMatch=m.optString("id");navigate(8);});formation.setTooltipText("Composition");
            for(View command:new View[]{half,formation}){LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(dp(48),dp(48));size.leftMargin=dp(6);commands.addView(command,size);}
            selection.addView(commands);clockHandler.post(clockTick);
        }
        List<JSONObject> events=new ArrayList<>(db.events(m));
        events.sort(Comparator.comparingInt((JSONObject e)->e.optInt("minute")).thenComparingInt(e->e.optInt("added")));
        matchTimeline(body,events,Math.max(1,clock.optInt("halfMinutes",45))*2);
        boolean wide=windowWidth()>=650;
        LinearLayout playerPane=body,journalPane=body;
        if(wide){
            LinearLayout workspace=row();workspace.setGravity(Gravity.TOP);body.addView(workspace);
            playerPane=column();journalPane=column();
            workspace.addView(playerPane,new LinearLayout.LayoutParams(0,-2,3));
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,2);
            size.leftMargin=dp(12);workspace.addView(journalPane,size);
        }
        LinearLayout actors=section(playerPane,"Joueurs");
        actors.addView(text("Touchez un joueur pour ajouter une action.",12,MUTED));
        matchPlayerCards(actors,m,played,wide?Math.max(3,Math.min(7,windowWidth()/160)):3);
        LinearLayout timeline=section(journalPane,"Chronologie");
        LinearLayout tools=row();
        tools.addView(button("Autre action",()->{livePlayerId="";eventForm(m,null);}),new LinearLayout.LayoutParams(0,-2,1));
        LinearLayout.LayoutParams opponentSize=new LinearLayout.LayoutParams(0,-2,1);opponentSize.leftMargin=dp(6);
        tools.addView(button("But adverse",()->eventForm(m,null,"opponentGoal")),opponentSize);
        timeline.addView(tools);
        if(db.canUndo(m))timeline.addView(button("Annuler la dernière saisie",()->{db.undoEvent(m);refreshKeepingScroll();}));
        if(events.isEmpty())empty(timeline,"Aucune action enregistrée.");
        for(JSONObject e:events){
            int accent=eventColor(e.optString("type"));
            LinearLayout event=row();event.setPadding(dp(8),0,dp(8),0);
            event.setBackground(background((accent&0xffffff)|0x0d000000,(accent&0xffffff)|0x30000000,6));
            String minute=e.optInt("minute")+"′"+(e.optInt("added")>0?"+"+e.optInt("added"):"");
            TextView time=strong(minute,11,accent);time.setSingleLine(true);event.addView(time,new LinearLayout.LayoutParams(dp(37),-2));
            event.addView(icon(eventGlyph(e.optString("type")),accent,17));
            String actor=e.optString("playerId").isEmpty()?db.clubName(e.optString("clubId")):Store.name(db.find("players",e.optString("playerId")));
            if(!e.optString("relatedPlayerId").isEmpty())actor+=" / "+Store.name(db.find("players",e.optString("relatedPlayerId")));
            String description=eventLabel(e.optString("type"))+(e.optBoolean("injuryRelated")?" (blessure)":"")+" · "+actor;
            TextView copy=strong(description,12,INK);copy.setPadding(dp(6),0,dp(4),0);
            copy.setMaxLines(2);copy.setEllipsize(TextUtils.TruncateAt.END);
            event.addView(copy,new LinearLayout.LayoutParams(0,-2,1));
            event.addView(icon("pencil",BLUE,16));
            event.setContentDescription(minute+" "+description+", modifier");tap(event,()->eventForm(m,e));
            event.setMinimumHeight(dp(48));
            LinearLayout.LayoutParams eventSize=new LinearLayout.LayoutParams(-1,-2);eventSize.bottomMargin=dp(2);timeline.addView(event,eventSize);
        }
        if(!played)body.addView(button("Terminer le match",()->showStyledDialog(new AlertDialog.Builder(this).setTitle("Terminer la rencontre ?").setMessage("Le chronomètre sera arrêté et le résultat enregistré.").setNegativeButton("Continuer",null).setPositiveButton("Terminer",(d,w)->run(()->clockCommand(m,"finish"))),0xff855019)));
    }
    private final Map<String,Bitmap> actionArt=new HashMap<>();
    private Bitmap actionArtwork(String name){
        if(!actionArt.containsKey(name)){
            BitmapFactory.Options options=new BitmapFactory.Options();options.inSampleSize=2;
            try(InputStream asset=getAssets().open(name+".png")){
                actionArt.put(name,BitmapFactory.decodeStream(asset,null,options));
            }catch(IOException missing){actionArt.put(name,null);}
        }
        return actionArt.get(name);
    }
    private void matchTimeline(LinearLayout parent,List<JSONObject> events,int duration){
        LinearLayout strip=section(parent,"Frise du match");
        View chart=new View(this){
            private final android.graphics.Paint paint=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(android.graphics.Canvas canvas){
                float left=dp(12), width=Math.max(0,getWidth()-2*left), y=dp(12);
                paint.setColor(0xffaec2db);paint.setStrokeWidth(dp(2));
                canvas.drawLine(left,y,left+width,y,paint);
                for(JSONObject event:events){
                    int minute=Math.max(0,Math.min(duration,event.optInt("minute")));
                    paint.setColor(eventColor(event.optString("type")));
                    canvas.drawCircle(left+width*minute/duration,y,dp(4),paint);
                }
                paint.setColor(MUTED);paint.setTextAlign(android.graphics.Paint.Align.CENTER);paint.setTextSize(dp(11));
                for(int i=0;i<=4;i++)canvas.drawText((duration*i/4)+"′",left+width*i/4,y+dp(18),paint);
            }
        };
        chart.setContentDescription(events.size()+" actions sur "+duration+" minutes");
        strip.addView(chart,new LinearLayout.LayoutParams(-1,dp(36)));
    }
    private void matchPlayerCards(LinearLayout parent,JSONObject match,boolean played,int columns){
        List<JSONObject> players=played?db.roster():livePlayers(match);
        if(players.stream().noneMatch(p->livePlayerId.equals(p.optString("id"))))livePlayerId="";
        if(players.isEmpty()){empty(parent,"Aucun joueur disponible.");return;}
        boolean showStatus=!played&&match.optBoolean("liveStarted");
        Set<String> fieldPlayers=new HashSet<>(onPitch(match));
        LinearLayout cards=column();
        LinearLayout line=row();
        int index=0;
        if(windowWidth()>=650)parent.addView(cards,new LinearLayout.LayoutParams(-1,-2));
        else{
            ScrollView picker=new ScrollView(this);
            picker.setNestedScrollingEnabled(true);
            picker.addView(cards);
            parent.addView(picker,new LinearLayout.LayoutParams(-1,dp(shortWindow()?136:210)));
        }
        for(JSONObject player:players){
            if(index%columns==0){
                line=row();
                line.setGravity(Gravity.TOP);
                line.setWeightSum(columns);
                cards.addView(line,new LinearLayout.LayoutParams(-1,-2));
            }
            index++;
            String id=player.optString("id");
            boolean selected=id.equals(livePlayerId);
            LinearLayout tile=column();
            tile.setGravity(Gravity.CENTER_HORIZONTAL);
            tile.setPadding(dp(4),dp(6),dp(4),dp(6));
            tile.setBackground(background(selected?0xffedf4fd:Color.WHITE,selected?0xff395a82:0xffdfe6ef));
            tile.setSelected(selected);
            tile.addView(portrait(player,0));
            TextView name=strong(Store.name(player),12,INK);
            name.setGravity(Gravity.CENTER);
            name.setSingleLine(true);
            name.setEllipsize(TextUtils.TruncateAt.END);
            tile.addView(name,new LinearLayout.LayoutParams(-1,-2));
            String status=showStatus?(fieldPlayers.contains(id)?" · Terrain":" · Banc"):"";
            TextView position=strong(positionCode(player)+status,11,roleColor(positionCode(player)));
            position.setSingleLine(true);
            tile.addView(position);
            FrameLayout cell=new FrameLayout(this);
            cell.setPadding(dp(3),dp(3),dp(3),dp(3));
            cell.addView(tile,new FrameLayout.LayoutParams(-1,-2));
            line.addView(cell,new LinearLayout.LayoutParams(0,-2,1));
            tap(tile,()->playerActionDialog(match,player));
        }
    }
    private void playerActionDialog(JSONObject match,JSONObject player){
        boolean historical="played".equals(match.optString("status"))||!match.optBoolean("liveStarted");
        LinearLayout panel=column();panel.setPadding(dp(14),dp(12),dp(14),dp(10));panel.setBackgroundColor(0xfff5f8fc);
        LinearLayout identity=row();identity.setBackground(background(Color.WHITE,0xffdce6ef,8));identity.setPadding(dp(8),dp(8),dp(10),dp(8));
        identity.addView(portrait(player,56),new LinearLayout.LayoutParams(dp(42),dp(56)));
        LinearLayout details=column();details.setPadding(dp(10),0,0,0);
        details.addView(strong(Store.name(player),18,INK));
        details.addView(text("Choisir une action",13,MUTED));
        identity.addView(details,new LinearLayout.LayoutParams(0,-2,1));
        identity.addView(positionBadge(player));panel.addView(identity);gap(panel,8);
        TextView selection=text("Aucune action sélectionnée",13,MUTED);
        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        String id=player.optString("id");
        AlertDialog dialog=new AlertDialog.Builder(this).setView(scroll).setNegativeButton("Annuler",null)
            .setNeutralButton("Profil",(d,w)->{playerId=id;profileTab=0;screen=1;render();})
            .setPositiveButton("Valider",null).create();
        String[] types={"goal","assist","shotOnTarget","recovery","turnover","save","injury","foul","yellow","red","white","substitution","playerEnter","playerExit"};
        String[] assets={"but","passe-decisive","tir-cadre","recuperation","perte-balle","arret-gardien","blessure","faute","carton-jaune","carton-rouge","carton-blanc","remplacement","entree","sortie"};
        String[] selected={""};View[] previous={null};
        int dialogWidth=Math.min(windowWidth()-24,620);
        int columns=dialogWidth>=500?4:3;
        int tileHeight=Math.min(114,(dialogWidth-28)/columns-6);
        LinearLayout line=null;
        for(int i=0;i<types.length;i++){
            if(i%columns==0){
                line=row();line.setWeightSum(columns);panel.addView(line,new LinearLayout.LayoutParams(-1,-2));
            }
            String type=types[i], title=type.equals("assist")?"Passe décisive":eventLabel(type);
            FrameLayout tile=new FrameLayout(this);tile.setPadding(dp(3),dp(3),dp(3),dp(3));
            tile.setBackground(background(Color.WHITE,0xffdce6ef,7));
            Bitmap artwork=actionArtwork(assets[i]);
            ImageView image=artwork==null?icon(eventGlyph(type),eventColor(type),24):new ImageView(this);
            if(artwork!=null)image.setImageBitmap(artwork);
            image.setScaleType(ImageView.ScaleType.FIT_CENTER);image.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            tile.addView(image,new FrameLayout.LayoutParams(-1,-1));
            if(artwork==null){TextView caption=strong(title,10,INK);caption.setGravity(Gravity.CENTER);tile.addView(caption,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));}
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,dp(tileHeight),1);
            size.setMargins(dp(3),dp(3),dp(3),dp(3));line.addView(tile,size);
            tile.setContentDescription(title);
            tap(tile,()->{
                if(previous[0]!=null){previous[0].setSelected(false);previous[0].setBackground(background(Color.WHITE,0xffdce6ef,7));}
                tile.setSelected(true);tile.setBackground(background(0xffe6f4eb,0xff25894f,7));
                previous[0]=tile;selected[0]=type;selection.setText(title);selection.setTextColor(0xff176c48);
                Button confirm=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
                confirm.setText(historical||needsEventDetails(type)?"Continuer":"Valider");
                confirm.setEnabled(true);
            });
        }
        gap(panel,8);panel.addView(selection);
        dialog.show();
        styleDialogActions(dialog,0xff176c48);
        Button confirm=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        confirm.setEnabled(false);
        confirm.setOnClickListener(v->run(()->{
            livePlayerId=id;
            String type=selected[0];
            if(type.equals("goal")||type.equals("substitution"))guidedTeamEvent(match,player,type);
            else quickEvent(match,type);
            dialog.dismiss();
        }));
        if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0));dialog.getWindow().setLayout(dp(dialogWidth),-2);}
    }
    private boolean needsEventDetails(String type){
        return "goal".equals(type)||"substitution".equals(type)||"playerEnter".equals(type)||"playerExit".equals(type);
    }
    private void guidedTeamEvent(JSONObject match,JSONObject player,String type)throws Exception{
        boolean goal=type.equals("goal"), played="played".equals(match.optString("status"));
        boolean direct=match.optBoolean("liveStarted")&&!played;
        String id=player.optString("id");
        Set<String> active=direct?onPitch(match):Collections.emptySet();
        List<JSONObject> eligible=direct?livePlayers(match):db.roster();
        if(direct)require(eligible.stream().anyMatch(p->id.equals(p.optString("id"))),"Choisissez un joueur sur la feuille de match.");
        if(direct&&goal)require(active.contains(id),"Le buteur doit être sur le terrain.");
        boolean selectedEnters=!goal&&direct&&!active.contains(id);
        List<JSONObject> candidates=new ArrayList<>();
        for(JSONObject candidate:eligible){
            String candidateId=candidate.optString("id");
            if(candidateId.equals(id))continue;
            if(!direct||active.contains(candidateId)==(goal||selectedEnters))candidates.add(candidate);
        }
        if(!goal)require(!candidates.isEmpty(),selectedEnters?"Aucun joueur à remplacer sur le terrain.":"Aucun remplaçant disponible sur la feuille de match.");
        Form f=new Form();
        f.group(goal?"Buteur · "+Store.name(player):(selectedEnters?"Entrant · ":"Sortant · ")+Store.name(player),goal?"ball":"exchange");
        List<String> names=new ArrayList<>(),ids=new ArrayList<>();
        names.add(goal?"Sans passe décisive":selectedEnters?"Choisir le joueur sortant":"Choisir le joueur entrant");ids.add("");
        for(JSONObject candidate:candidates){names.add(Store.name(candidate)+" · "+positionCode(candidate));ids.add(candidate.optString("id"));}
        f.pick("partner",goal?"Passe décisive":selectedEnters?"Qui sort du terrain ?":"Qui entre sur le terrain ?",names,ids,"");
        if(!goal)f.pick("reason","Motif du remplacement",Arrays.asList("Non précisé","Sans blessure","Sur blessure"),Arrays.asList("","other","injury"),"");
        long atOpening=elapsed(match);
        JSONObject event=newTeamEvent(match,type,atOpening);
        CheckBox changeScore=new CheckBox(this);
        if(!direct){
            f.group("Moment de l’action","clock");
            f.pair("minute","Minute",event.optString("minute"),true,"added","Temps additionnel",event.optString("added"),true);
            if(goal&&played){
                changeScore.setText(R.string.update_goal_score);changeScore.setMinHeight(dp(48));f.box.addView(changeScore);
            }
        }
        f.show(goal?"Confirmer le but":"Confirmer le remplacement",()->{
            String partner=f.get("partner");
            if(!goal)require(!partner.isEmpty(),"Choisissez le deuxième joueur pour valider le remplacement.");
            Store.put(event,"playerId",goal||selectedEnters?id:partner);
            Store.put(event,"relatedPlayerId",goal||selectedEnters?partner:id);
            if(!goal){
                String reason=f.get("reason");
                Store.put(event,"injuryRelated","injury".equals(reason));
                if(!reason.isEmpty())Store.put(event,"substitutionReason",reason);
            }
            if(!direct){
                int minute=number(f.get("minute")),added=number(f.get("added"));
                Store.put(event,"minute",minute);Store.put(event,"added",added);
                Store.put(event,"elapsedSeconds",((long)minute+added)*60);
                Store.put(event,"source","correction");
            }
            Store.put(event,"recordedAt",java.time.Instant.now().toString());
            db.editEvent(match,event,"",goal&&(!played||changeScore.isChecked()));
            announce(goal?(partner.isEmpty()?"But enregistré":"But et passe décisive enregistrés"):"Remplacement enregistré");
        });
    }
    private JSONObject newTeamEvent(JSONObject match,String type,long secondsElapsed){
        JSONObject clock=matchClock(match);
        int half=clock.optInt("halfMinutes",45);
        String phase=clock.optString("phase","first");
        long display=LiveClock.display(secondsElapsed,clock.isNull("firstEndSeconds")?null:clock.optLong("firstEndSeconds"),half,phase);
        int minute=(int)Math.ceil(display/60.0),limit=half*("second".equals(phase)||"ended".equals(phase)?2:1);
        JSONObject event=Store.object("id",Store.id(),"type",type,"clubId",db.ownClub(),"source","tablet");
        Store.put(event,"minute",Math.min(limit,minute));Store.put(event,"added",Math.max(0,minute-limit));
        Store.put(event,"elapsedSeconds",secondsElapsed);return event;
    }
    private void quickEvent(JSONObject match,String type)throws Exception{
        if("played".equals(match.optString("status"))||!match.optBoolean("liveStarted")||needsEventDetails(type)){eventForm(match,null,type);return;}
        boolean opponent=type.equals("opponentGoal");require(opponent||!livePlayerId.isEmpty(),"Choisissez d’abord le joueur concerné.");
        if(!opponent){boolean selected=false;for(JSONObject p:livePlayers(match))selected|=livePlayerId.equals(p.optString("id"));require(selected,"Choisissez un joueur sur la feuille de match.");if(!Arrays.asList("yellow","red","white","secondYellow","assist").contains(type))require(onPitch(match).contains(livePlayerId),"Ce joueur est sur le banc. Enregistrez d’abord son entrée en jeu.");}
        if(type.equals("assist")){
            JSONObject goal=null;for(JSONObject e:db.events(match))if(e.optString("type").equals("goal")&&db.ownClub().equals(e.optString("clubId")))goal=e;
            require(goal!=null,"Enregistrez d’abord le but.");require(goal.optString("relatedPlayerId").isEmpty()&&!goal.optString("playerId").equals(livePlayerId),"Le dernier but doit avoir un buteur différent et une passe libre.");
            JSONObject copy=Store.cloneObject(goal);Store.put(copy,"relatedPlayerId",livePlayerId);db.editEvent(match,copy,"",false);announce("Passe décisive enregistrée");refreshKeepingScroll();return;
        }
        JSONObject event=newTeamEvent(match,opponent?"goal":type,elapsed(match));
        if(opponent)Store.put(event,"clubId",db.ownClub().equals(match.optString("homeClubId"))?match.optString("awayClubId"):match.optString("homeClubId"));
        Store.put(event,"playerId",opponent?"":livePlayerId);Store.put(event,"recordedAt",java.time.Instant.now().toString());db.editEvent(match,event,"",true);announce(eventLabel(opponent?"goal":type)+" enregistré"+(opponent?" · Adversaire":" · "+Store.name(db.find("players",livePlayerId))));refreshKeepingScroll();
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
        boolean liveEntry=existing==null&&match.optBoolean("liveStarted")&&!"played".equals(match.optString("status"));
        List<JSONObject> available=new ArrayList<>(liveEntry?livePlayers(match):db.roster());
        if(!liveEntry)for(String key:new String[]{"playerId","relatedPlayerId"}){
            String id=event.optString(key);JSONObject historical=db.find("players",id);
            if(historical!=null&&available.stream().noneMatch(player->id.equals(player.optString("id"))))available.add(historical);
        }
        f.records("playerId","Joueur / entrant",available,event.optString("playerId"),true);f.records("relatedPlayerId","Passeur / joueur sortant",available,event.optString("relatedPlayerId"),true);f.group("Compléments","pencil");
        boolean editReason="substitution".equals(event.optString("type"));
        if(editReason)f.pick("substitutionReason","Motif du remplacement",Arrays.asList("Non précisé","Sans blessure","Sur blessure"),Arrays.asList("","other","injury"),event.optBoolean("injuryRelated")?"injury":event.optString("substitutionReason"));
        f.note("note","Commentaire",event.optString("note"));
        CheckBox score=new CheckBox(this);score.setText(R.string.update_goal_score);score.setMinHeight(dp(48));score.setChecked(!"played".equals(match.optString("status")));f.box.addView(score);
        if(existing!=null)f.box.addView(button("Supprimer ce fait",()->showStyledDialog(new AlertDialog.Builder(this).setTitle("Supprimer cette action ?").setMessage("La suppression pourra être annulée depuis la chronologie.").setNegativeButton("Conserver",null).setPositiveButton("Supprimer",(d,w)->run(()->{db.editEvent(match,null,existing.optString("id"),score.isChecked());f.dismiss();render();})),RED)));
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
            if(type.equals("substitution")&&editReason){
                String reason=f.get("substitutionReason");
                Store.put(event,"substitutionReason",reason);Store.put(event,"injuryRelated","injury".equals(reason));
            }else if(!type.equals("substitution")){event.remove("substitutionReason");event.remove("injuryRelated");}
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
            for(JSONObject p:candidates){if(used.contains(p.optString("id")))continue;String pos=positionCode(p);int fit=pos.equals(role)?10000:positionCategory(pos).equals(positionCategory(role))?5000:0;int points=fit+playerPoints(p);if(points>bestScore){best=p;bestScore=points;}}
            if(best==null)ids.add("");else{used.add(best.optString("id"));ids.add(best.optString("id"));}
        }
        String system=SYSTEMS[bestSystem];
        if(windowWidth()>=650){
            LinearLayout workspace=row();workspace.setGravity(Gravity.TOP);
            LinearLayout pitchPane=column();pitchPane.setPadding(0,0,dp(8),0);
            LinearLayout listPane=column();listPane.setPadding(dp(8),0,0,0);
            workspace.addView(pitchPane,new LinearLayout.LayoutParams(0,-2,1.15f));
            workspace.addView(listPane,new LinearLayout.LayoutParams(0,-2,0.85f));
            body.addView(workspace,new LinearLayout.LayoutParams(-1,-2));
            pitchPane.addView(strong("Terrain · "+system,18,INK));gap(pitchPane,6);
            pitch(pitchPane,system,ids,null,false);
            LinearLayout list=section(listPane,"Joueurs retenus");
            for(int i=0;i<ids.size();i++){String id=ids.get(i);if(id.isEmpty())continue;JSONObject p=db.find("players",id);actionRow(list,"shirt",Store.name(p),ROLES[bestSystem][i]+" · "+playerPoints(p)+" points",()->{playerId=id;screen=1;profileTab=1;render();});}
        }else{
            pitch(system,ids,null);
            LinearLayout list=section("Joueurs retenus");
            for(int i=0;i<ids.size();i++){String id=ids.get(i);if(id.isEmpty())continue;JSONObject p=db.find("players",id);actionRow(list,"shirt",Store.name(p),ROLES[bestSystem][i]+" · "+playerPoints(p)+" points",()->{playerId=id;screen=1;profileTab=1;render();});}
        }
    }
    private void statistics(boolean best){
        if(best){bestTeam();return;}List<JSONObject> players=db.roster();players.sort((a,b)->Integer.compare(playerPoints(b),playerPoints(a)));
        int goals=0,assists=0,maxContribution=0;
        List<Map<String,Integer>> metrics=new ArrayList<>();
        for(JSONObject p:players){
            Map<String,Integer> stats=db.stats(p);
            metrics.add(stats);
            goals+=stats.get("goals");
            assists+=stats.get("assists");
            maxContribution=Math.max(maxContribution,stats.get("goals")+stats.get("assists"));
        }
        int green=0xff176c48, purple=0xff633bac;
        LinearLayout overview=section("Championnat");
        overview.addView(text("Saison active · matchs joués avec score renseigné",13,MUTED));
        gap(overview,12);
        LinearLayout totals=row();
        statTile(totals,"Joueurs",players.size(),BLUE,0xffe6f0ff);
        statTile(totals,"Buts",goals,green,0xffe2f5eb);
        statTile(totals,"Passes",assists,purple,0xfff0e9fb);
        overview.addView(totals);
        LinearLayout c=section("Performances par joueur");
        if(players.isEmpty())empty(c,"Aucun joueur enregistré pour cette saison.");
        int index=0;
        for(JSONObject p:players){
            Map<String,Integer> s=metrics.get(index++);
            int playerGoals=s.get("goals"),playerAssists=s.get("assists");
            LinearLayout player=row();
            player.setPadding(0,dp(9),0,dp(9));
            player.setMinimumHeight(dp(88));
            player.addView(portrait(p,76),new LinearLayout.LayoutParams(dp(57),dp(76)));
            LinearLayout details=column();
            details.setPadding(dp(10),0,0,0);
            details.addView(strong(Store.name(p),15,INK));
            details.addView(text(p.optString("position")+" · "+s.get("matches")+" matchs",12,MUTED));
            LinearLayout labels=row();
            TextView goalLabel=strong(playerGoals+" buts",12,green);
            goalLabel.setPadding(0,0,dp(12),0);
            labels.addView(goalLabel);
            labels.addView(strong(playerAssists+" passes",12,purple));
            details.addView(labels);
            LinearLayout bar=row();
            bar.setBackground(background(0xffedf2f8,0));
            bar.setClipToOutline(true);
            addStatBarSegment(bar,green,playerGoals);
            addStatBarSegment(bar,purple,playerAssists);
            addStatBarSegment(bar,0xffedf2f8,maxContribution-playerGoals-playerAssists);
            details.addView(bar,new LinearLayout.LayoutParams(-1,dp(8)));
            player.addView(details,new LinearLayout.LayoutParams(0,-2,1));
            c.addView(player,new LinearLayout.LayoutParams(-1,-2));
            tap(player,()->{playerId=p.optString("id");profileTab=1;screen=1;render();});
        }
    }
    private void statTile(LinearLayout parent,String label,int value,int color,int tint){
        LinearLayout tile=column();
        tile.setGravity(Gravity.CENTER);
        tile.setBackground(background(tint,0));
        tile.addView(strong(String.valueOf(value),25,color));
        tile.addView(strong(label,12,color));
        LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,dp(76),1);
        size.setMargins(dp(2),0,dp(2),0);
        parent.addView(tile,size);
    }
    private void addStatBarSegment(LinearLayout bar,int color,int value){
        if(value<=0)return;
        View segment=new View(this);
        segment.setBackgroundColor(color);
        bar.addView(segment,new LinearLayout.LayoutParams(0,-1,value));
    }
    private JSONObject standingRecord(){
        List<JSONObject> records=db.teamRecords("standings");if(!records.isEmpty())return records.get(0);
        JSONObject record=Store.object("id",Store.id(),"teamId",db.teamId(),"seasonId",db.seasonId(),"name","Championnat");
        Store.put(record,"rows",new JSONArray().put(Store.object("clubId",db.ownClub(),"wins","0","draws","0","losses","0","goalsFor","0","goalsAgainst","0")));return record;
    }
    private int standingPoints(JSONObject row){return Math.max(0,row.optInt("wins"))*3+Math.max(0,row.optInt("draws"));}
    private int standingDifference(JSONObject row){return Math.max(0,row.optInt("goalsFor"))-Math.max(0,row.optInt("goalsAgainst"));}
    private void standings(){
        JSONObject record=standingRecord();LinearLayout summary=section(record.optString("name","Championnat"));
        boolean official="official".equals(record.optString("source"));
        empty(summary,official?"Classement officiel importé · Pts = 3 × G + N":"Classement de la saison active · Pts = 3 × G + N");
        summary.addView(button("Compétition et participants",()->{
            Form f=new Form();f.group("Championnat","trophy");f.field("name","Nom de la compétition",record.optString("name","Championnat"),false);
            Set<String> used=new HashSet<>();for(JSONObject row:Store.list(record.optJSONArray("rows")))used.add(row.optString("clubId"));List<JSONObject> available=new ArrayList<>();for(JSONObject club:db.all("clubs"))if(!used.contains(club.optString("id")))available.add(club);
            f.records("club","Ajouter un club",available,"",true);
            f.show("Gérer le classement",()->{require(!db.teamId().isEmpty(),"Choisissez une équipe.");JSONObject copy=Store.cloneObject(record);Store.put(copy,"name",f.get("name").isEmpty()?"Championnat":f.get("name"));if(!f.get("club").isEmpty())copy.optJSONArray("rows").put(Store.object("clubId",f.get("club"),"wins","0","draws","0","losses","0","goalsFor","0","goalsAgainst","0"));db.save("standings",copy);});
        }));
        List<JSONObject> rows=Store.list(record.optJSONArray("rows"));rows.removeIf(row->db.find("clubs",row.optString("clubId"))==null);
        rows.sort((x,y)->{
            int result=Integer.compare(standingPoints(y),standingPoints(x));
            if(result==0&&official&&x.optInt("officialRank")>0&&y.optInt("officialRank")>0)result=Integer.compare(x.optInt("officialRank"),y.optInt("officialRank"));
            if(result==0)result=Integer.compare(standingDifference(y),standingDifference(x));
            if(result==0)result=Integer.compare(y.optInt("goalsFor"),x.optInt("goalsFor"));
            if(result==0)result=Integer.compare(x.optInt("goalsAgainst"),y.optInt("goalsAgainst"));
            return result==0?db.clubName(x.optString("clubId")).compareToIgnoreCase(db.clubName(y.optString("clubId"))):result;
        });
        LinearLayout table=section("Classement du championnat");
        table.setBackground(background(Color.WHITE,0xffd5e0ed,9));
        table.setClipToOutline(true);
        boolean full=windowWidth()>=650;
        LinearLayout headings=row();headings.setBackground(background(0xff172b45,0,8));
        standingCell(headings,"#",32,Color.WHITE,true);
        standingCell(headings,"Club",0,Color.WHITE,true);
        String[] labels=full?new String[]{"MJ","G","N","P","BP","BC","DB","Pts"}:new String[]{"MJ","DB","Pts"};
        for(String label:labels)standingCell(headings,label,full?40:32,Color.WHITE,true);
        if(full)standingCell(headings,"5 derniers",108,Color.WHITE,true);
        table.addView(headings,new LinearLayout.LayoutParams(-1,dp(36)));
        for(int i=0;i<rows.size();i++){
            JSONObject row=rows.get(i);boolean own=db.ownClub().equals(row.optString("clubId"));
            int zone=standingZoneColor(rows.size(),i+1);
            LinearLayout title=row();
            title.setBackgroundColor(zone!=0?(zone&0xffffff)|0x20000000:own?0xffedf5ff:i%2==0?Color.WHITE:0xfff5f8fc);
            standingCell(title,String.valueOf(i+1),32,zone==0?BLUE:zone,true);
            String clubId=row.optString("clubId");
            LinearLayout club=row();
            club.addView(crest(clubId),new LinearLayout.LayoutParams(dp(26),dp(30)));
            standingCell(club,db.clubName(clubId),0,own?BLUE:INK,own);
            title.addView(club,new LinearLayout.LayoutParams(0,-1,1));
            int wins=Math.max(0,row.optInt("wins")),draws=Math.max(0,row.optInt("draws")),losses=Math.max(0,row.optInt("losses"));
            int diff=standingDifference(row),points=standingPoints(row);
            int[] values=full?new int[]{wins+draws+losses,wins,draws,losses,Math.max(0,row.optInt("goalsFor")),Math.max(0,row.optInt("goalsAgainst")),diff,points}:new int[]{wins+draws+losses,diff,points};
            for(int n=0;n<values.length;n++){
                boolean difference=n==values.length-2, total=n==values.length-1;
                standingCell(title,(difference&&diff>0?"+":"")+values[n],full?40:32,total?BLUE:difference&&diff<0?RED:INK,total);
            }
            if(full){
                LinearLayout results=row();results.setGravity(Gravity.CENTER);
                JSONArray form=row.optJSONArray("form");int size=form==null?0:form.length();
                for(int n=size-5;n<size;n++){
                    String outcome=n<0?"":form.optString(n);
                    int color="W".equals(outcome)?0xff217447:"L".equals(outcome)?RED:MUTED;
                    standingCell(results,"W".equals(outcome)?"✓":"L".equals(outcome)?"×":"D".equals(outcome)?"−":"·",20,color,true);
                }
                title.addView(results,new LinearLayout.LayoutParams(dp(108),-1));
            }
            table.addView(title,new LinearLayout.LayoutParams(-1,dp(48)));
            tap(title,()->standingForm(record,row));
        }if(rows.isEmpty())empty(table,"Ajoutez les clubs participants.");
    }
    private void standingCell(LinearLayout line,String value,int width,int color,boolean bold){
        TextView cell=bold?strong(value,13,color):text(value,13,color);
        cell.setGravity(width==0?Gravity.CENTER_VERTICAL|Gravity.START:Gravity.CENTER);
        cell.setSingleLine(true);cell.setEllipsize(TextUtils.TruncateAt.END);
        if(width==0)cell.setPadding(dp(6),0,dp(4),0);
        line.addView(cell,new LinearLayout.LayoutParams(dp(width),-1,width==0?1:0));
    }
    private int standingZoneColor(int count,int rank){
        JSONObject team=db.find("teams",db.teamId());
        if(team==null)return 0;
        if(count==14&&"team-fcbj-fanion-n2".equals(db.teamId())){
            if(rank==1)return 0xff1c995c;
            if(rank==11)return 0xffd88b11;
            if(rank>=12)return 0xffda4558;
        }
        if(count==18&&"Ligue 1".equals(team.optString("level"))){
            if(rank<=3||rank==5||rank==6)return 0xff3973d6;
            if(rank==4)return 0xff8661c2;
            if(rank==16)return 0xffd88b11;
            if(rank>=17)return 0xffda4558;
        }
        return 0;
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
        pitch(body,system,ids,edit,false);
    }
    private void pitch(LinearLayout parent,String system,List<String> ids,Action edit,boolean horizontal){
        pitch(parent,system,ids,edit,horizontal,null);
    }
    private void pitch(LinearLayout parent,String system,List<String> ids,Action edit,boolean horizontal,JSONObject draft){
        boolean formationScreen=screen==8;
        boolean compact=windowWidth()>=600||formationScreen;
        LinearLayout field=horizontal?row():column();
        field.setPadding(dp(8),dp(compact?10:18),dp(8),dp(compact?10:18));
        field.setBackground(new PitchDrawable(horizontal));field.setClipToOutline(true);
        int fieldWidth=shortWindow()?400:620;
        LinearLayout.LayoutParams flp=new LinearLayout.LayoutParams(parent==body&&!horizontal&&windowWidth()>fieldWidth+32?dp(fieldWidth):-1,-2);
        flp.gravity=Gravity.CENTER_HORIZONTAL;flp.bottomMargin=dp(12);parent.addView(field,flp);
        int index=0,systemIndex=Math.max(0,Arrays.asList(SYSTEMS).indexOf(system));
        int[] rows=pitchRows(system);
        boolean portraitTablet=formationScreen&&windowWidth()>=650&&!horizontal;
        int verticalPhoto=formationScreen?Math.max(32,Math.min(portraitTablet?100:48,
            (getResources().getConfiguration().screenHeightDp-310)/rows.length-(portraitTablet?56:46))):68;
        int maxColumns=1;
        for(int count:rows) maxColumns=Math.max(maxColumns,count);
        int fieldArea=(int)((windowWidth()-44)*3/4.35f);
        int portraitCardWidth=portraitTablet?Math.min(98,(fieldArea-16)/maxColumns-6):88;
        for(int count:rows){
            LinearLayout line=horizontal?column():row();line.setGravity(Gravity.CENTER);
            // Reserve the same column width on every line, including the goalkeeper's.
            line.setWeightSum(maxColumns);
            LinearLayout.LayoutParams rlp=horizontal?new LinearLayout.LayoutParams(0,-2,1):new LinearLayout.LayoutParams(-1,-2);
            if(!horizontal)rlp.bottomMargin=dp(portraitTablet?10:compact?4:14);
            field.addView(line,rlp);
            for(int col=0;col<count;col++){
                String id=index<ids.size()?ids.get(index):"";JSONObject p=db.find("players",id);
                LinearLayout slot=column();slot.setGravity(Gravity.CENTER);slot.setPadding(dp(4),dp(4),dp(4),dp(4));
                slot.setBackground(background(p==null?0x44325348:0xfffbfcfe,p==null?0x99ffffff:0xffdce6ef,8));slot.setClipToOutline(true);
                int photoHeight=horizontal?60:compact?verticalPhoto:0;
                FrameLayout photo=portrait(p,photoHeight);
                if(p==null){
                    photo.removeAllViews();
                    photo.setBackgroundColor(Color.TRANSPARENT);
                    photo.addView(icon("plus",Color.WHITE,28),new FrameLayout.LayoutParams(dp(28),dp(28),Gravity.CENTER));
                }
                if(compact)slot.addView(photo,new LinearLayout.LayoutParams(-1,dp(photoHeight)));
                else slot.addView(photo);
                TextView name=strong(p==null?"Choisir":Store.name(p),12,p==null?Color.WHITE:INK);name.setGravity(Gravity.CENTER);name.setSingleLine(true);name.setEllipsize(TextUtils.TruncateAt.END);slot.addView(name,new LinearLayout.LayoutParams(-1,dp(compact?19:23)));
                String position=ROLES[systemIndex][Math.min(index,10)];
                int roleInk=roleColor(position);
                TextView role=strong(position,11,p==null?Color.WHITE:roleInk);role.setGravity(Gravity.CENTER);
                role.setPadding(dp(6),0,dp(6),0);
                if(p!=null)role.setBackground(background((roleInk&0xffffff)|0x18000000,0,4));
                slot.addView(role,new LinearLayout.LayoutParams(-2,dp(compact?17:20)));
                LinearLayout.LayoutParams lp=horizontal?new LinearLayout.LayoutParams(-1,-2):new LinearLayout.LayoutParams(0,-2,1);
                FrameLayout cell=new FrameLayout(this);
                cell.setPadding(dp(3),dp(horizontal?2:0),dp(3),dp(horizontal?2:0));
                int cardWidth=draft!=null&&windowWidth()>=650?-1:windowWidth()>=650?dp(horizontal?84:portraitCardWidth):-1;
                cell.addView(slot,new FrameLayout.LayoutParams(cardWidth,-2,Gravity.CENTER));
                line.addView(cell,lp);
                slot.setContentDescription(role.getText()+", "+(p==null?"poste libre":Store.name(p)));
                if(edit!=null)tap(slot,edit);else if(p!=null){final String player=id;tap(slot,()->{playerId=player;screen=1;render();});}
                if(draft!=null){
                    formationDragSource(slot,id);
                    formationDropTarget(cell,draft,index);
                }
                index++;
            }
        }
    }
    private void formation(){
        if(windowWidth()>=650){
            tabletFormation();
            return;
        }
        LinearLayout controls=card(body),matchLine=row();
        controls.addView(matchLine,new LinearLayout.LayoutParams(-1,-2));
        LinearLayout picker=column();matchLine.addView(picker,new LinearLayout.LayoutParams(0,-2,1));
        JSONObject m=matchPicker(picker,true);if(m==null)return;
        picker.getChildAt(0).setLayoutParams(new LinearLayout.LayoutParams(-1,dp(48)));
        JSONObject saved=formationFor(m.optString("id"));
        if(formationDraft!=null&&!m.optString("id").equals(formationDraft.optString("matchId")))formationDraft=null;
        JSONObject draft=formationDraft==null?saved:formationDraft;
        String system=SYSTEMS[TacticalLayout.index(draft.optString("formation"))];
        LinearLayout.LayoutParams editSize=new LinearLayout.LayoutParams(dp(48),dp(48));editSize.leftMargin=dp(6);
        View editor=iconButton("pencil","Modifier la composition",()->formationEditor(draft));editor.setTooltipText("Modifier la composition");
        matchLine.addView(editor,editSize);
        controls.addView(choice(Arrays.asList(SYSTEMS),TacticalLayout.index(system),index->{
            if(SYSTEMS[index].equals(system))return;
            reviseFormation(draft,SYSTEMS[index],lineup(draft),formationBench(draft));
        }));
        empty(controls,"Appui long sur un joueur, puis glisse-le vers un poste ou le banc.");
        if(formationDraft!=null)controls.addView(primary("Enregistrer la composition","pitch",()->{
            db.saveComposition(draft);
            formationDraft=null;
            refreshKeepingScroll();
            announce("Composition enregistrée.");
        }));
        HorizontalScrollView rosterScroll=new HorizontalScrollView(this);
        LinearLayout rosterStrip=row();
        rosterScroll.addView(rosterStrip);
        controls.addView(strong("Effectif de l’équipe",13,INK));
        controls.addView(rosterScroll);
        for(JSONObject player:db.roster()){
            String id=player.optString("id");
            boolean selected=lineup(draft).contains(id)||formationBench(draft).contains(id);
            LinearLayout entry=column();
            View tile=formationProfile(player,player.optString("position"),"",BLUE,()->formationEditor(draft));
            entry.addView(tile);
            Button toggle=button(selected?"Retirer":"Ajouter au banc",()->{
                if(!selected){
                    if(!db.selectableForFormation(player)){announce("Ce joueur est indisponible.");return;}
                    moveFormationPlayer(draft,id,BENCH_DROP);
                    return;
                }
                List<String> starters=lineup(draft),reserves=formationBench(draft);
                int slot=starters.indexOf(id);
                if(slot>=0)starters.set(slot,"");
                reserves.remove(id);
                reviseFormation(draft,system,starters,reserves);
            });
            entry.addView(toggle);
            rosterStrip.addView(entry,new LinearLayout.LayoutParams(dp(146),-2));
            formationDragSource(tile,id);
        }
        TextView benchTarget=strong("Déposer sur le banc",13,BLUE);
        benchTarget.setPadding(dp(8),dp(8),dp(8),dp(8));
        body.addView(benchTarget);
        formationDropTarget(benchTarget,draft,BENCH_DROP);
        pitch(body,system,lineup(draft),()->formationEditor(draft),false,draft);
        List<JSONObject> reserves=new ArrayList<>();JSONArray ids=draft.optJSONArray("benchIds");
        if(ids!=null)for(int i=0;i<ids.length();i++){JSONObject p=db.find("players",ids.optString(i));if(p!=null)reserves.add(p);}
        LinearLayout bench=section(body,"Banc · "+reserves.size());
        formationDropTarget(bench,draft,BENCH_DROP);
        if(reserves.isEmpty())empty(bench,"Aucun remplaçant sélectionné.");
        else for(JSONObject reserve:reserves){
            LinearLayout player=row();player.setMinimumHeight(dp(48));
            player.addView(portrait(reserve,40),new LinearLayout.LayoutParams(dp(30),dp(40)));
            TextView label=strong(Store.name(reserve),13,INK);label.setPadding(dp(8),0,0,0);label.setSingleLine(true);label.setEllipsize(TextUtils.TruncateAt.END);
            player.addView(label,new LinearLayout.LayoutParams(0,-2,1));player.addView(positionBadge(reserve));bench.addView(player);
            tap(player,()->{playerId=reserve.optString("id");profileTab=0;screen=1;render();});
            formationDragSource(player,reserve.optString("id"));
        }
        LinearLayout staff=section(body,"Encadrement");
        String coachName=draft.optString("coachName");
        JSONObject coach=null;
        for(JSONObject player:db.roster())if(!coachName.isEmpty()&&coachName.equalsIgnoreCase(Store.name(player))){coach=player;break;}
        staff.addView(formationProfile(coach,"Coach",coachName,0xff633bac,profileAction(coach)));
        gap(staff,6);
        JSONObject captain=db.find("players",draft.optString("captainId"));
        staff.addView(formationProfile(captain,"Capitaine","",0xff855019,profileAction(captain)));
    }
    private void tabletFormation(){
        LinearLayout workspace=row();
        workspace.setGravity(Gravity.TOP);
        boolean wide=windowWidth()>=950&&getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        LinearLayout field=column(), details=column();
        LinearLayout matchParent=details,tacticParent=details,staffParent=details;
        {
            // On tablets in both orientations the control band spans the full page,
            // above the pitch and the player lists.
            LinearLayout headerCard=card(body);
            headerCard.setPadding(dp(10),dp(7),dp(10),dp(7));
            headerCard.setBackground(background(0xfffbfdff,0xffcfdbe8,12));
            headerCard.setElevation(dp(2));
            LinearLayout header=row();
            header.setGravity(Gravity.TOP);
            headerCard.addView(header);
            matchParent=column();
            tacticParent=column();
            staffParent=column();
            header.addView(matchParent,new LinearLayout.LayoutParams(0,-2,3));
            View separatorOne=new View(this);separatorOne.setBackgroundColor(0xffdbe4ed);
            LinearLayout.LayoutParams separatorSize=new LinearLayout.LayoutParams(dp(1),-1);
            separatorSize.setMargins(dp(4),dp(4),dp(4),dp(4));
            header.addView(separatorOne,separatorSize);
            LinearLayout.LayoutParams tacticsSize=new LinearLayout.LayoutParams(0,-2,2);
            tacticsSize.leftMargin=dp(8);
            header.addView(tacticParent,tacticsSize);
            View separatorTwo=new View(this);separatorTwo.setBackgroundColor(0xffdbe4ed);
            LinearLayout.LayoutParams separatorSizeTwo=new LinearLayout.LayoutParams(dp(1),-1);
            separatorSizeTwo.setMargins(dp(4),dp(4),dp(4),dp(4));
            header.addView(separatorTwo,separatorSizeTwo);
            LinearLayout.LayoutParams staffSize=new LinearLayout.LayoutParams(0,-2,4);
            staffSize.leftMargin=dp(8);
            header.addView(staffParent,staffSize);
        }
        workspace.addView(field,new LinearLayout.LayoutParams(0,-2,wide?44:49));
        LinearLayout.LayoutParams detailsSize=new LinearLayout.LayoutParams(0,-2,wide?56:51);
        detailsSize.leftMargin=dp(12);
        workspace.addView(details,detailsSize);
        body.addView(workspace,new LinearLayout.LayoutParams(-1,-2));
        LinearLayout controls=compactSection(matchParent,"Rencontre");
        JSONObject match=tabletMatchSummary(controls,true);
        if(match==null)return;
        String matchId=match.optString("id");
        if(formationDraft!=null&&!matchId.equals(formationDraft.optString("matchId")))formationDraft=null;
        JSONObject draft=formationDraft==null?formationFor(matchId):formationDraft;
        String system=SYSTEMS[TacticalLayout.index(draft.optString("formation"))];
        List<String> starters=lineup(draft), reserves=formationBench(draft);
        LinearLayout tactical=compactSection(tacticParent,"Schéma tactique");
        Button tacticalButton=button(system,()->showTacticalChooser(system,chosenSystem->{
            if(!chosenSystem.equals(system))reviseFormation(draft,chosenSystem,lineup(draft),formationBench(draft));
        }));
        tacticalButton.setTextSize(18);tacticalButton.setTextColor(INK);compactButton(tacticalButton);
        tactical.addView(tacticalButton);
        LinearLayout staff=compactSection(staffParent,"Encadrement");
        LinearLayout staffActions=row();staffActions.setGravity(Gravity.CENTER_VERTICAL);staffActions.setWeightSum(3f);
        staff.addView(staffActions);
        List<JSONObject> roster=db.roster();
        JSONObject captain=db.find("players",draft.optString("captainId"));
        JSONObject coachPlayer=null;String coachName=draft.optString("coachName","");
        for(JSONObject player:db.roster())if(!coachName.isEmpty()&&coachName.equalsIgnoreCase(Store.name(player))){coachPlayer=player;break;}
        View coachSlot=formationProfile(coachPlayer,"Coach",coachName.isEmpty()?"Glisser un joueur":coachName,0xff633bac,profileAction(coachPlayer));
        View captainSlot=formationProfile(captain,"Capitaine",captain==null?"Glisser un joueur":Store.name(captain),0xff855019,profileAction(captain));
        formationStaffDropTarget(coachSlot,draft,false);
        formationStaffDropTarget(captainSlot,draft,true);
        LinearLayout.LayoutParams staffSlotLp=new LinearLayout.LayoutParams(0,-2,1);staffSlotLp.setMargins(0,0,dp(4),0);
        staffActions.addView(coachSlot,staffSlotLp);
        LinearLayout.LayoutParams captainSlotLp=new LinearLayout.LayoutParams(0,-2,1);captainSlotLp.setMargins(0,0,dp(4),0);
        staffActions.addView(captainSlot,captainSlotLp);
        Button save=primary("Enregistrer la composition","pitch",()->{
            db.saveComposition(draft);
            formationDraft=null;
            refreshKeepingScroll();
            announce("Composition enregistrée.");
        });
        save.setText("Enregistrer");
        compactButton(save);
        save.setTextSize(11);
        save.setMinHeight(dp(34));
        save.setMinimumHeight(dp(34));
        save.setPadding(dp(6),0,dp(6),0);
        save.setEnabled(formationDraft!=null);
        save.setAlpha(formationDraft==null?.55f:1f);
        staffActions.addView(save,new LinearLayout.LayoutParams(0,dp(34),1));

        LinearLayout pitchPanel=section(field,"Terrain · "+system);
        pitchPanel.addView(text("Appui long pour déplacer un joueur",13,MUTED));
        gap(pitchPanel,8);
        pitch(pitchPanel,system,starters,()->formationEditor(draft),false,draft);

        LinearLayout groups=wide?row():column();
        groups.setGravity(Gravity.TOP);
        details.addView(groups);
        LinearLayout benchParent=groups, rosterParent=groups;
        if(wide){
            benchParent=column();
            rosterParent=column();
            groups.addView(benchParent,new LinearLayout.LayoutParams(0,-2,2));
            LinearLayout.LayoutParams rosterSize=new LinearLayout.LayoutParams(0,-2,3);
            rosterSize.leftMargin=dp(10);
            groups.addView(rosterParent,rosterSize);
        }
        LinearLayout bench=section(benchParent,"Banc de touche · "+reserves.size());
        formationDropTarget(bench,draft,BENCH_DROP);
        List<JSONObject> substitutes=new ArrayList<>();
        for(String id:reserves){JSONObject player=db.find("players",id);if(player!=null)substitutes.add(player);}
        if(substitutes.isEmpty())empty(bench,"Glisse un joueur ici.");
        else tabletFormationGrid(bench,substitutes,draft,system,starters,reserves,wide?2:3);
        List<JSONObject> availableRoster=new ArrayList<>();
        for(JSONObject player:roster){
            String id=player.optString("id");
            if(!starters.contains(id)&&!reserves.contains(id))availableRoster.add(player);
        }
        LinearLayout squad=section(rosterParent,"Effectif disponible · "+availableRoster.size());
        if(availableRoster.isEmpty())empty(squad,"Tous les joueurs disponibles sont déjà affectés.");
        else tabletFormationGrid(squad,availableRoster,draft,system,starters,reserves,3);
    }
    private void tabletFormationGrid(LinearLayout panel,List<JSONObject> players,JSONObject draft,String system,List<String> starters,List<String> reserves,int columns){
        LinearLayout line=null;
        for(int i=0;i<players.size();i++){
            if(i%columns==0){
                line=row();
                line.setWeightSum(columns);
                panel.addView(line,new LinearLayout.LayoutParams(-1,-2));
            }
            JSONObject player=players.get(i);
            String id=player.optString("id");
            boolean starter=starters.contains(id), reserve=reserves.contains(id);
            boolean selected=starter||reserve, available=db.selectableForFormation(player);
            FrameLayout tile=new FrameLayout(this);
            LinearLayout card=column();
            card.setGravity(Gravity.CENTER_HORIZONTAL);
            card.setPadding(dp(4),dp(4),dp(4),dp(5));
            card.setBackground(background(reserve?0xfffff8e9:0xfff0f5fa,starter?0xff94bde5:0xffdce6ef,8));
            card.addView(portrait(player,52),new LinearLayout.LayoutParams(-1,dp(52)));
            TextView name=strong(Store.name(player),11,INK);
            name.setGravity(Gravity.CENTER);
            name.setSingleLine(true);
            name.setEllipsize(TextUtils.TruncateAt.END);
            card.addView(name,new LinearLayout.LayoutParams(-1,-2));
            String role=player.optString("position");
            View roleBadge=positionBadge(player);
            ((LinearLayout)roleBadge).setGravity(Gravity.CENTER);
            card.addView(roleBadge,new LinearLayout.LayoutParams(-1,dp(23)));
            if(!available){
                TextView status=text("Indisponible",10,RED);status.setGravity(Gravity.CENTER);status.setSingleLine(true);
                card.addView(status,new LinearLayout.LayoutParams(-1,-2));
            }else if(starter||reserve){
                TextView status=text(starter?"Titulaire":"Remplaçant",10,MUTED);status.setGravity(Gravity.CENTER);status.setSingleLine(true);
                card.addView(status,new LinearLayout.LayoutParams(-1,-2));
            }
            tile.addView(card,new FrameLayout.LayoutParams(-1,-2));
            // A tap on a roster card is intentionally passive. Drag-and-drop and
            // the +/- control are the only composition actions on this screen.
            if(available||selected)formationDragSource(card,id);
            if(id.equals(draft.optString("captainId"))){
                TextView captainBadge=strong("C",13,0xff5a4300);
                captainBadge.setGravity(Gravity.CENTER);
                captainBadge.setBackground(background(0xffffc928,Color.WHITE,14));
                captainBadge.setContentDescription("Capitaine");
                tile.addView(captainBadge,new FrameLayout.LayoutParams(dp(28),dp(28),Gravity.TOP|Gravity.START));
            }
            if(available||selected){
                TextView toggle=strong(selected?"×":"+",16,selected?BLUE:0xff176c48);
                toggle.setGravity(Gravity.CENTER);
                toggle.setBackground(background(selected?Color.WHITE:0xffe6f5ed,selected?0xffdce6ef:0xffa8d7bb,7));
                toggle.setContentDescription((selected?"Retirer ":"Ajouter au banc : ")+Store.name(player));
                tap(toggle,()->{
                    if(!selected){moveFormationPlayer(draft,id,BENCH_DROP);return;}
                    List<String> nextStarters=lineup(draft), nextReserves=formationBench(draft);
                    int slot=nextStarters.indexOf(id);
                    if(slot>=0)nextStarters.set(slot,"");
                    nextReserves.remove(id);
                    reviseFormation(draft,system,nextStarters,nextReserves);
                });
                // The action stays in the lower-left corner so it never covers a crest or injury badge.
                tile.addView(toggle,new FrameLayout.LayoutParams(dp(30),dp(30),Gravity.BOTTOM|Gravity.START));
            }
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,1);
            size.setMargins(dp(2),dp(3),dp(2),dp(3));
            line.addView(tile,size);
        }
    }
    private void formationDragSource(View view,String playerId){
        if(playerId.isEmpty())return;
        view.setOnLongClickListener(source->{
            if(!db.selectableForFormation(db.find("players",playerId))){
                announce("Ce joueur est indisponible.");
                return true;
            }
            return source.startDragAndDrop(null,new View.DragShadowBuilder(source),playerId,0);
        });
    }
    private void formationDropTarget(View target,JSONObject draft,int destination){
        target.setOnDragListener((view,event)->{
            if(!(event.getLocalState() instanceof String))return false;
            switch(event.getAction()){
                case DragEvent.ACTION_DRAG_ENTERED:
                    view.setAlpha(.65f);break;
                case DragEvent.ACTION_DRAG_EXITED:
                case DragEvent.ACTION_DRAG_ENDED:
                    view.setAlpha(1f);break;
                case DragEvent.ACTION_DROP:
                    view.setAlpha(1f);
                    String playerId=(String)event.getLocalState();
                    // Finish drag dispatch before rebuilding the view hierarchy.
                    view.post(()->moveFormationPlayer(draft,playerId,destination));
                    break;
                default:break;
            }
            return true;
        });
    }
    private void formationStaffDropTarget(View target,JSONObject draft,boolean captain){
        target.setOnDragListener((view,event)->{
            if(!(event.getLocalState() instanceof String))return false;
            switch(event.getAction()){
                case DragEvent.ACTION_DRAG_ENTERED:view.setAlpha(.65f);break;
                case DragEvent.ACTION_DRAG_EXITED:
                case DragEvent.ACTION_DRAG_ENDED:view.setAlpha(1f);break;
                case DragEvent.ACTION_DROP:
                    view.setAlpha(1f);
                    String playerId=(String)event.getLocalState();
                    JSONObject player=db.find("players",playerId);
                    if(player!=null&&db.selectableForFormation(player)){
                        JSONObject copy=Store.cloneObject(draft);
                        if(captain)Store.put(copy,"captainId",playerId);else Store.put(copy,"coachName",Store.name(player));
                        formationDraft=copy;refreshKeepingScroll();
                    }
                    break;
                default:break;
            }
            return true;
        });
    }
    private List<String> formationBench(JSONObject draft){
        List<String> players=new ArrayList<>();
        JSONArray reserves=draft.optJSONArray("benchIds");
        if(reserves!=null)for(int i=0;i<reserves.length();i++)players.add(reserves.optString(i));
        return players;
    }
    private void moveFormationPlayer(JSONObject draft,String playerId,int destination){
        if(screen!=8||!formationMatch.equals(draft.optString("matchId")))return;
        List<String> starters=lineup(draft),reserves=formationBench(draft);
        if(TacticalLayout.movePlayer(starters,reserves,playerId,destination))
            reviseFormation(draft,SYSTEMS[TacticalLayout.index(draft.optString("formation"))],starters,reserves);
    }
    private void reviseFormation(JSONObject draft,String system,List<String> starters,List<String> reserves){
        JSONObject copy=Store.cloneObject(draft);
        JSONObject assignments=new JSONObject();
        List<String> keys=TacticalLayout.keys(system);
        Set<String> participants=new LinkedHashSet<>();
        for(int i=0;i<starters.size();i++){
            String id=starters.get(i);
            if(!id.isEmpty()&&participants.add(id))Store.put(assignments,keys.get(i),id);
        }
        JSONArray bench=new JSONArray();
        for(String id:reserves)if(!id.isEmpty()&&participants.add(id))bench.put(id);
        Store.put(copy,"formation",system);
        Store.put(copy,"assignments",assignments);
        JSONObject positions=new JSONObject(),oldPositions=draft.optJSONObject("positions");
        if(oldPositions!=null&&system.equals(draft.optString("formation"))){
            List<String> oldStarters=lineup(draft);
            for(int i=0;i<starters.size();i++){
                String player=starters.get(i);
                JSONObject position=oldPositions.optJSONObject(oldStarters.get(i));
                if(!player.isEmpty()&&position!=null)Store.put(positions,player,position);
            }
        }
        Store.put(copy,"positions",positions);
        Store.put(copy,"benchIds",bench);
        Store.put(copy,"participantIds",new JSONArray(participants));
        if(copy.optString("title").isEmpty()){
            JSONObject match=db.find("matches",formationMatch);
            if(match!=null)Store.put(copy,"title",matchName(match));
        }
        formationDraft=copy;
        refreshKeepingScroll();
    }
    private Action profileAction(JSONObject player){
        return player==null?null:()->{playerId=player.optString("id");profileTab=0;screen=1;render();};
    }
    private View formationProfile(JSONObject player,String role,String fallback,int color,Action action){
        LinearLayout tile=row();tile.setMinimumHeight(dp(52));tile.setPadding(dp(6),dp(4),dp(6),dp(4));
        tile.setBackground(background((color&0xffffff)|0x0d000000,(color&0xffffff)|0x33000000,7));
        if(player==null)tile.addView(icon(role.equals("Coach")?"users":role.equals("Capitaine")?"shield":"plus",color,24));
        else tile.addView(portrait(player,40),new LinearLayout.LayoutParams(dp(30),dp(40)));
        LinearLayout words=column();words.setPadding(dp(6),0,0,0);
        TextView tag=strong(role,11,color);tag.setSingleLine(true);words.addView(tag);
        TextView name=strong(player==null?(fallback.isEmpty()?"À définir":fallback):Store.name(player),13,INK);
        name.setSingleLine(true);name.setEllipsize(TextUtils.TruncateAt.END);words.addView(name);
        tile.addView(words,new LinearLayout.LayoutParams(0,-2,1));
        if(action!=null)tap(tile,action);
        return tile;
    }
    private void formationChoice(String title,List<JSONObject> players,String current,java.util.function.Consumer<String> selected){
        LinearLayout panel=column();panel.setPadding(dp(12),dp(8),dp(12),dp(8));
        ScrollView scroll=new ScrollView(this);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(title).setView(scroll).setNegativeButton("Annuler",null)
            .setNeutralButton("Retirer",(d,w)->selected.accept("")).create();
        int columns=windowWidth()>=650?3:2;
        LinearLayout line=null;
        for(int i=0;i<players.size();i++){
            if(i%columns==0){line=row();line.setWeightSum(columns);panel.addView(line,new LinearLayout.LayoutParams(-1,-2));}
            JSONObject player=players.get(i);String id=player.optString("id"),position=positionCode(player);
            View tile=formationProfile(player,id.equals(current)?"Sélectionné":position,"",roleColor(position),()->{selected.accept(id);dialog.dismiss();});
            LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,1);size.setMargins(dp(3),dp(3),dp(3),dp(3));line.addView(tile,size);
        }
        if(players.isEmpty())empty(panel,"Aucun joueur disponible pour cette sélection.");
        dialog.show();styleDialogActions(dialog,0);
        if(dialog.getWindow()!=null){dialog.getWindow().setBackgroundDrawable(background(Color.WHITE,0,10));dialog.getWindow().setLayout(dp(Math.min(windowWidth()-24,680)),-2);}
    }
    private void formationEditor(JSONObject saved){
        JSONObject copy=Store.cloneObject(saved);
        JSONObject original=copy.optJSONObject("assignments")==null?new JSONObject():copy.optJSONObject("assignments");
        JSONArray originalBench=copy.optJSONArray("benchIds");
        List<JSONObject> eligiblePlayers=new ArrayList<>(db.roster());
        Set<String> known=new HashSet<>();
        for(JSONObject player:eligiblePlayers)known.add(player.optString("id"));
        Set<String> historical=new LinkedHashSet<>();
        for(Iterator<String> it=original.keys();it.hasNext();)historical.add(original.optString(it.next()));
        if(originalBench!=null)for(int i=0;i<originalBench.length();i++)historical.add(originalBench.optString(i));
        for(String id:historical)if(!id.isEmpty()&&!known.contains(id)){
            JSONObject player=db.find("players",id);
            eligiblePlayers.add(player==null?Store.object("id",id,"name","Joueur archivé"):player);
        }
        Form f=new Form();f.group("Encadrement et tactique","pitch");f.pick("formation","Schéma",SYSTEMS,copy.optString("formation","4-3-3"));f.field("coachName","Coach",copy.optString("coachName"),false);
        // Keep original slot keys when opening a PC composition; do not normalize history.
        Set<String> previousKeys=new LinkedHashSet<>();for(Iterator<String> it=original.keys();it.hasNext();)previousKeys.add(it.next());List<String> slotKeys=TacticalLayout.savedKeys(copy.optString("formation","4-3-3"),previousKeys);
        Map<String,JSONObject> byId=new HashMap<>();
        for(JSONObject player:eligiblePlayers)byId.put(player.optString("id"),player);
        Map<String,String> starters=new LinkedHashMap<>();
        for(String key:slotKeys)starters.put(key,original.optString(key));
        Set<String> reserves=new LinkedHashSet<>();
        if(originalBench!=null)for(int i=0;i<originalBench.length();i++)reserves.add(originalBench.optString(i));
        String[] captain={copy.optString("captainId")};
        f.group("Les titulaires","shirt");LinearLayout starterBox=column();f.box.addView(starterBox);
        f.group("Banc de touche","users");LinearLayout benchBox=column();f.box.addView(benchBox);
        f.group("Capitaine","shield");LinearLayout captainBox=column();f.box.addView(captainBox);
        Runnable[] redraw={null};
        redraw[0]=()->{
            starterBox.removeAllViews();benchBox.removeAllViews();captainBox.removeAllViews();
            int scheme=Math.max(0,Arrays.asList(SYSTEMS).indexOf(f.get("formation")));
            int columns=windowWidth()>=650?3:2;
            LinearLayout line=null;
            for(int i=0;i<slotKeys.size();i++){
                if(i%columns==0){line=row();line.setWeightSum(columns);starterBox.addView(line,new LinearLayout.LayoutParams(-1,-2));}
                String key=slotKeys.get(i),current=starters.get(key),role=ROLES[scheme][i%11];
                View tile=formationProfile(byId.get(current),role,"Choisir",roleColor(role),()->{
                    List<JSONObject> choices=new ArrayList<>();
                    for(JSONObject candidate:eligiblePlayers){
                        String id=candidate.optString("id");
                        if(id.equals(current)||(!starters.containsValue(id)&&known.contains(id)&&db.selectableForFormation(candidate)))choices.add(candidate);
                    }
                    formationChoice("Choisir · "+role,choices,current,id->{
                        starters.put(key,id);reserves.remove(id);
                        if(!starters.containsValue(captain[0]))captain[0]="";
                        redraw[0].run();
                    });
                });
                LinearLayout.LayoutParams size=new LinearLayout.LayoutParams(0,-2,1);size.setMargins(dp(3),dp(3),dp(3),dp(3));line.addView(tile,size);
            }
            for(String id:reserves)benchBox.addView(formationProfile(byId.get(id),"Remplaçant", "",0xff633bac,()->{
                showStyledDialog(new AlertDialog.Builder(this).setTitle(Store.name(byId.get(id))).setMessage("Retirer ce joueur du banc ?")
                    .setNegativeButton("Garder",null).setPositiveButton("Retirer",(d,w)->{reserves.remove(id);redraw[0].run();}),RED);
            }));
            benchBox.addView(button("Ajouter un remplaçant",()->{
                List<JSONObject> choices=new ArrayList<>();
                for(JSONObject player:eligiblePlayers){
                    String id=player.optString("id");
                    if(!starters.containsValue(id)&&!reserves.contains(id)&&known.contains(id)&&db.selectableForFormation(player))choices.add(player);
                }
                formationChoice("Ajouter au banc",choices,"",id->{if(!id.isEmpty()){reserves.add(id);redraw[0].run();}});
            }));
            captainBox.addView(formationProfile(byId.get(captain[0]),"Capitaine","Choisir dans l’effectif",0xff855019,()->{
                List<JSONObject> choices=new ArrayList<>();
                for(JSONObject player:eligiblePlayers)if(db.selectableForFormation(player)||player.optString("id").equals(captain[0]))choices.add(player);
                formationChoice("Choisir le capitaine",choices,captain[0],id->{captain[0]=id;redraw[0].run();});
            }));
        };
        f.picks.get("formation").setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            public void onNothingSelected(AdapterView<?> v){}
            public void onItemSelected(AdapterView<?> parent,View view,int selected,long id){redraw[0].run();}
        });
        redraw[0].run();
        f.show("Composition",()->{
            JSONObject result=new JSONObject();Set<String> selected=new LinkedHashSet<>();Set<String> previous=new HashSet<>();for(Iterator<String> it=original.keys();it.hasNext();)previous.add(original.optString(it.next()));if(originalBench!=null)for(int i=0;i<originalBench.length();i++)previous.add(originalBench.optString(i));
            boolean systemChanged=!f.get("formation").equals(copy.optString("formation","4-3-3"));
            for(int index=0;index<slotKeys.size();index++){
                String id=starters.get(slotKeys.get(index));if(id.isEmpty())continue;
                require(selected.add(id),"Un joueur ne peut occuper deux postes");
                require(previous.contains(id)||db.selectableForFormation(db.find("players",id)),"Ce joueur est indisponible.");
                Store.put(result,TacticalLayout.editedKey(slotKeys,index,systemChanged),id);
            }
            JSONArray bench=new JSONArray();for(String id:reserves){require(selected.add(id),"Un titulaire ne peut aussi être sur le banc");require(previous.contains(id)||db.selectableForFormation(db.find("players",id)),"Ce remplaçant est indisponible.");bench.put(id);}
            Store.put(copy,"assignments",result);Store.put(copy,"benchIds",bench);Store.put(copy,"participantIds",new JSONArray(selected));Store.put(copy,"captainId",captain[0]);Store.put(copy,"formation",f.get("formation"));Store.put(copy,"coachName",f.get("coachName"));db.saveComposition(copy);formationDraft=null;
        });
    }
    private void settings(){
        LinearLayout local=section("Votre application");LinearLayout identity=row();identity.addView(appLogo(34));TextView label=strong("SR1 FOOT · Données locales",16,INK);label.setPadding(dp(10),0,0,0);identity.addView(label);local.addView(identity);empty(local,"Gratuit · sans compte · sans abonnement");
        LinearLayout team=section("Équipe et saison");team.addView(strong(teamName(),16,INK));team.addView(button("Choisir la saison",this::seasonDialog));team.addView(button("Gérer les clubs et équipes",()->navigate(2)));
        LinearLayout backups=section("Sauvegardes");
        backups.addView(primary("Exporter mes données","download",()->{pendingExport=db.export().getBytes(StandardCharsets.UTF_8);createDocument("application/json","SR1-Foot-Android.json");}));
        backups.addView(button("Importer une sauvegarde",()->showStyledDialog(new AlertDialog.Builder(this).setTitle("Remplacer les données Android ?").setMessage("L’import remplacera uniquement les données de cette application Android. Exportez une sauvegarde pour les conserver.").setNegativeButton("Annuler",null).setPositiveButton("Choisir le fichier",(d,w)->{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,IMPORT);}),0xff855019)));
        empty(backups,"Conservez une copie avant un import ou une désinstallation. Les fichiers d’origine du PC ne sont jamais modifiés.");
        LinearLayout about=section("À propos");empty(about,"Version Android native 0.3 · interface tactile. L’application fonctionne sans connexion au PC.");
        if(db.all("teams").isEmpty())about.addView(button("Créer un exemple fictif pour tester",this::demo));
    }
    private void createDocument(String type,String name){Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(type);i.putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(i,EXPORT);}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==CAMERA){finishCameraCapture(result);return;}if(result!=RESULT_OK||data==null||data.getData()==null){pendingExport=null;photoResult=null;return;}Uri uri=data.getData();run(()->{if(request==EXPORT){require(pendingExport!=null,"Export interrompu : relance l’export");try(OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException("Fichier inaccessible");out.write(pendingExport);}pendingExport=null;Toast.makeText(this,"Fichier exporté",Toast.LENGTH_SHORT).show();}else{byte[] bytes;try(InputStream in=getContentResolver().openInputStream(uri)){if(in==null)throw new IOException("Fichier inaccessible");bytes=Store.readStream(in,64*1024*1024);}require(bytes.length<=64*1024*1024,"Fichier trop volumineux (64 Mo maximum)");if(request==IMPORT){db.importBackup(new String(bytes,StandardCharsets.UTF_8));selectedMatch="";formationMatch="";render();}else if(request==PHOTO){require(bytes.length<=4*1024*1024,"Choisis une photo de moins de 4 Mo");BitmapFactory.Options bounds=new BitmapFactory.Options();bounds.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,bounds);require(bounds.outWidth>0&&bounds.outHeight>0,"Image non reconnue");if(photoResult!=null)photoResult.accept("data:image/png;base64,"+Base64.encodeToString(bytes,Base64.NO_WRAP));photoResult=null;}}});}
    private void demo()throws Exception{require(db.all("teams").isEmpty()&&db.all("players").isEmpty()&&db.all("clubs").isEmpty(),"L’exemple n’est disponible que lorsque la base est vide.");JSONObject club=Store.object("id",Store.id(),"name","Club Démo","city","Ville exemple"),away=Store.object("id",Store.id(),"name","Adversaire Démo"),team=Store.object("id",Store.id(),"name","Équipe Démo","clubId",club.optString("id"),"format","11");db.save("clubs",club);db.save("clubs",away);db.save("teams",team);db.setting("activeTeamId",team.optString("id"));for(int i=0;i<18;i++)db.save("players",Store.object("id",Store.id(),"teamId",team.optString("id"),"clubId",club.optString("id"),"seasonId","","firstName","Joueur","lastName",String.valueOf(i+1),"position",POSITIONS[i%POSITIONS.length]));JSONObject m=Store.object("id",Store.id(),"teamId",team.optString("id"),"seasonId","","date",LocalDate.now().toString(),"time","20:00","competition","Amicale","status","planned","homeClubId",club.optString("id"),"awayClubId",away.optString("id"));db.save("matches",m);render();}
}
