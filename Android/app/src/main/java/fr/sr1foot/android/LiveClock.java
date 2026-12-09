package fr.sr1foot.android;

/** Time calculations shared with the PC's first-half / break / second-half clock. */
public final class LiveClock {
    private LiveClock() {}
    public static long elapsed(long stored,Long started,long now){return stored+(started==null?0:Math.max(0,(now-started)/1000));}
    public static long display(long elapsed,Long firstEnd,int halfMinutes,String phase){return firstEnd==null||phase.equals("break")?elapsed:halfMinutes*60L+elapsed-firstEnd;}
    public static String label(long seconds){seconds=Math.max(0,seconds);return String.format(java.util.Locale.ROOT,"%02d:%02d",seconds/60,seconds%60);}
}
