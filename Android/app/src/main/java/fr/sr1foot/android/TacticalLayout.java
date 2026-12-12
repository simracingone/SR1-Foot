package fr.sr1foot.android;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Pure Java geometry. Slot identities stay stable when reading old compositions. */
public final class TacticalLayout {
    public static final String[] SYSTEMS={"4-3-3","4-3-1-2","4-4-2","4-5-1","3-4-3","4-2-3-1","4-2-2-2","3-5-2","3-1-4-2","3-1-5-1","5-3-2","5-4-1","2-4-4","2-5-3"};
    public static final String[][] ROLES={
        {"AG","BU","AD","MC","MDC","MC","DG","DC","DC","DD","G"},
        {"BU","BU","MOC","MC","MDC","MC","DG","DC","DC","DD","G"},
        {"BU","BU","MG","MC","MC","MD","DG","DC","DC","DD","G"},
        {"BU","MG","MC","MOC","MC","MD","DG","DC","DC","DD","G"},
        {"AG","BU","AD","MG","MC","MC","MD","DC","DC","DC","G"},
        {"BU","MG","MOC","MD","MDC","MDC","DG","DC","DC","DD","G"},
        {"BU","BU","MOC","MOC","MDC","MDC","DG","DC","DC","DD","G"},
        {"BU","BU","MG","MC","MOC","MC","MD","DC","DC","DC","G"},
        {"BU","BU","MG","MC","MC","MD","MDC","DC","DC","DC","G"},
        {"BU","MG","MC","MOC","MC","MD","MDC","DC","DC","DC","G"},
        {"BU","BU","MC","MDC","MC","DG","DC","DC","DC","DD","G"},
        {"BU","MG","MC","MC","MD","DG","DC","DC","DC","DD","G"},
        {"AG","BU","BU","AD","MG","MC","MC","MD","DC","DC","G"},
        {"AG","BU","AD","MG","MC","MOC","MC","MD","DC","DC","G"}
    };

    private TacticalLayout() {}
    static boolean movePlayer(List<String> starters,List<String> bench,String player,int destination) {
        int source=starters.indexOf(player);
        if(destination==-1){
            if(source<0&&bench.contains(player))return false;
            if(source>=0)starters.set(source,"");
            bench.add(player);
            return true;
        }
        if(source==destination)return false;
        String displaced=starters.set(destination,player);
        bench.remove(player);
        if(source>=0)starters.set(source,displaced);
        else if(!displaced.isEmpty())bench.add(displaced);
        return true;
    }
    public static int index(String system) {
        for(int i=0;i<SYSTEMS.length;i++)if(SYSTEMS[i].equals(system))return i;
        return 0;
    }
    public static int[] rows(String system) {
        String[] parts=SYSTEMS[index(system)].split("-");
        int[] rows=new int[parts.length+1];
        for(int i=0;i<parts.length;i++)rows[i]=Integer.parseInt(parts[parts.length-1-i]);
        rows[rows.length-1]=1;return rows;
    }

    /** Coordinates used by the compact tactical previews (front to back). */
    public static float[][] previewCoordinates(String system) {
        int[] lines=rows(system);
        float[][] result=new float[11][2];
        int index=0;
        int outfieldLines=Math.max(1,lines.length-1);
        for(int line=0;line<lines.length;line++) {
            int count=lines[line];
            float y=line==lines.length-1?88f:20f+(54f*line/Math.max(1,outfieldLines-1));
            for(int col=0;col<count && index<result.length;col++) {
                float x;
                if(count==1)x=50f;
                else if(count==2)x=36f+(28f*col);
                else if(count==3)x=28f+(22f*col);
                else if(count==4)x=16f+(68f*col/3f);
                else x=10f+(80f*col/4f);
                result[index++]=new float[]{x,y};
            }
        }
        return result;
    }
    public static List<String> keys(String system) {
        List<String> result=new ArrayList<>();int row=0;
        for(int count:rows(system)){for(int col=0;col<count;col++)result.add(row+"-"+col);row++;}
        return result;
    }
    public static List<String> savedKeys(String system,Set<String> previous) {
        List<String> canonical=keys(system);List<String> result=new ArrayList<>();
        for(int i=0;i<canonical.size();i++)result.add(previous.contains("slot-"+i)?"slot-"+i:canonical.get(i));
        // Unknown legacy slots are retained rather than silently deleting their players.
        for(String key:previous)if(!result.contains(key))result.add(key);
        return result;
    }

    public static String editedKey(List<String> originalKeys,int index,boolean systemChanged) {
        return systemChanged&&index<11?"slot-"+index:originalKeys.get(index);
    }
}
