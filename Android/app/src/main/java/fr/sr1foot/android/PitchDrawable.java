package fr.sr1foot.android;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;

/** Native pitch backdrop shared by Formation and the season's best eleven. */
public final class PitchDrawable extends Drawable {
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path outline=new Path();
    private final boolean horizontal;
    public PitchDrawable(){this(false);}
    public PitchDrawable(boolean horizontal){this.horizontal=horizontal;}
    @Override public void draw(Canvas c){
        c.save();c.translate(getBounds().left,getBounds().top);
        float w=getBounds().width(),h=getBounds().height();
        if(horizontal){
            c.translate(w,0);c.rotate(90);
            float swap=w;w=h;h=swap;
        }
        paint.setStyle(Paint.Style.FILL);paint.setColor(0xff197748);
        if(horizontal)c.drawRoundRect(0,0,w,h,18,18,paint);
        else{
            float radius=Math.min(w,h)*.035f;
            outline.reset();outline.addRoundRect(0,0,w,h,radius,radius,Path.Direction.CW);c.clipPath(outline);
            c.drawRect(0,0,w,h,paint);
        }
        for(int i=1;i<10;i+=2){paint.setColor(0xff238653);c.drawRect(0,h*i/10,w,h*(i+1)/10,paint);}
        paint.setColor(0x99ffffff);paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(2);
        RectF field=new RectF(w*.04f,h*.025f,w*.96f,h*.975f);c.drawRect(field,paint);
        c.drawLine(field.left,h/2,field.right,h/2,paint);c.drawCircle(w/2,h/2,Math.min(w,h)*.15f,paint);
        c.drawRect(w*.20f,field.top,w*.80f,h*.16f,paint);c.drawRect(w*.20f,h*.84f,w*.80f,field.bottom,paint);
        c.drawRect(w*.35f,field.top,w*.65f,h*.08f,paint);c.drawRect(w*.35f,h*.92f,w*.65f,field.bottom,paint);c.restore();
    }
    @Override public void setAlpha(int a){paint.setAlpha(a);invalidateSelf();}
    @Override public void setColorFilter(ColorFilter f){paint.setColorFilter(f);invalidateSelf();}
    @Override public int getOpacity(){return PixelFormat.TRANSLUCENT;}
}
