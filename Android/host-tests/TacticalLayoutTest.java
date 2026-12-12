package fr.sr1foot.android;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.LinkedHashSet;

/** Host tests require Java only: no emulator, phone, network or app database. */
public final class TacticalLayoutTest {
    private static void check(boolean value,String message){if(!value)throw new AssertionError(message);}
    public static void main(String[] args){
        for(String system:TacticalLayout.SYSTEMS){
            int total=0;for(int count:TacticalLayout.rows(system))total+=count;
            int index=TacticalLayout.index(system);List<String> keys=TacticalLayout.keys(system);
            check(total==11,"Wrong player count: "+system);
            check(keys.size()==11&&new HashSet<>(keys).size()==11,"Duplicate slots: "+system);
            check(TacticalLayout.ROLES[index].length==11,"Missing roles: "+system);
            check("G".equals(TacticalLayout.ROLES[index][10]),"Goalkeeper not last: "+system);
        }
        List<String> nativeKeys=TacticalLayout.savedKeys("4-3-3",new LinkedHashSet<>(Arrays.asList("slot-10","slot-2")));
        check(nativeKeys.get(2).equals("slot-2")&&nativeKeys.get(10).equals("slot-10"),"Native numbering was sorted alphabetically");
        List<String> sparse=TacticalLayout.savedKeys("4-3-3",new LinkedHashSet<>(Arrays.asList("2-0")));
        check(sparse.get(6).equals("2-0"),"A saved defender moved into attack");
        List<String> legacy=TacticalLayout.savedKeys("4-3-3",new LinkedHashSet<>(Arrays.asList("legacy-slot")));
        check(legacy.contains("legacy-slot"),"Legacy historical slot disappeared");
        check("slot-6".equals(TacticalLayout.editedKey(sparse,6,true)),"Changing system lost a defender in a row-based slot");
        check("2-0".equals(TacticalLayout.editedKey(sparse,6,false)),"Saving without changing system rewrote a historical key");
        check("legacy-slot".equals(TacticalLayout.editedKey(legacy,11,true)),"Changing system dropped an extra historical slot");
        check(TacticalLayout.index("unsupported")==0,"Unknown formation fallback missing");
        List<String> starters=Arrays.asList("a","b","");
        List<String> bench=new java.util.ArrayList<>(Arrays.asList("c"));
        check(TacticalLayout.movePlayer(starters,bench,"a",1)
            &&starters.equals(Arrays.asList("b","a","")),"Occupied positions must swap");
        check(TacticalLayout.movePlayer(starters,bench,"a",2)
            &&starters.equals(Arrays.asList("b","","a")),"Vacant position must accept a starter");
        check(TacticalLayout.movePlayer(starters,bench,"c",0)
            &&starters.get(0).equals("c")&&bench.equals(Arrays.asList("b")),"Bench replacement must retain the outgoing starter");
        check(TacticalLayout.movePlayer(starters,bench,"a",-1)
            &&starters.get(2).isEmpty()&&bench.equals(Arrays.asList("b","a")),"Bench drop must clear the field position");
        check(!TacticalLayout.movePlayer(starters,bench,"a",-1)
            &&!TacticalLayout.movePlayer(starters,bench,"c",0),"Dropping in place must be a no-op");
        check(TacticalLayout.movePlayer(starters,bench,"d",1)
            &&starters.get(1).equals("d"),"Roster player must fill a vacant position");
        System.out.println("14 systems verified; native, sparse and legacy historical slots preserved.");
    }
}
