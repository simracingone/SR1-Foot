package fr.sr1foot.android;

import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.drawable.Drawable;

/** Small native vector icon family, drawn locally without fonts or image services. */
public final class AppIcon extends Drawable {
    private final String name;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);

    public AppIcon(String name, int color) {
        this.name = name;
        paint.setColor(color);
        paint.setStrokeWidth(1.7f);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeJoin(Paint.Join.ROUND);
        paint.setStyle(Paint.Style.STROKE);
    }

    private void line(Canvas c, float a, float b, float x, float y) { c.drawLine(a,b,x,y,paint); }
    private void path(Canvas c, float... points) {
        Path p = new Path();
        p.moveTo(points[0],points[1]);
        for(int i=2;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
        c.drawPath(p,paint);
    }

    @Override public void draw(Canvas canvas) {
        canvas.save();
        canvas.translate(getBounds().left,getBounds().top);
        canvas.scale(getBounds().width()/24f,getBounds().height()/24f);
        switch(name) {
            case "exchange":path(canvas,3,7,20,7,16,3);path(canvas,21,17,4,17,8,21);break;
            case "card":canvas.drawRoundRect(6,2,18,22,2,2,paint);line(canvas,9,7,15,7);break;
            case "bolt":path(canvas,14,2,5,14,11,14,9,22,20,9,13,9,14,2);break;
            case "midfield":path(canvas,12,2,22,12,12,22,2,12,12,2);line(canvas,7,12,17,12);line(canvas,12,7,12,17);break;
            case "glove":path(canvas,6,21,3,12,5,10,8,14,8,4,10,3,12,13,12,3,14,3,16,13,17,5,19,6,20,16,17,21,6,21);break;
            case "home": path(canvas,3,10,12,3,21,10);path(canvas,5,9,5,21,10,21,10,14,14,14,14,21,19,21,19,9);break;
            case "users": canvas.drawCircle(9,7,3,paint);path(canvas,2,21,2,18,4,14,14,14,16,18,16,21);canvas.drawCircle(18,8,2,paint);path(canvas,19,14,22,17,22,21);break;
            case "calendar": canvas.drawRoundRect(3,5,21,21,2,2,paint);line(canvas,3,10,21,10);line(canvas,8,3,8,7);line(canvas,16,3,16,7);line(canvas,8,14,10,14);line(canvas,14,14,16,14);line(canvas,8,17,10,17);break;
            case "live": canvas.drawCircle(12,12,2,paint);canvas.drawArc(6,5,18,19,-55,110,false,paint);canvas.drawArc(6,5,18,19,125,110,false,paint);canvas.drawArc(2,1,22,23,-55,110,false,paint);canvas.drawArc(2,1,22,23,125,110,false,paint);break;
            case "more":canvas.drawCircle(5,12,1,paint);canvas.drawCircle(12,12,1,paint);canvas.drawCircle(19,12,1,paint);break;
            case "shield": case "club":path(canvas,12,2,21,5,20,14,17,19,12,22,7,19,4,14,3,5,12,2);path(canvas,8,11,11,14,16,8);break;
            case "settings":canvas.drawCircle(12,12,4,paint);for(int i=0;i<8;i++){double a=i*Math.PI/4;line(canvas,12+(float)Math.cos(a)*7,12+(float)Math.sin(a)*7,12+(float)Math.cos(a)*10,12+(float)Math.sin(a)*10);}canvas.drawCircle(12,12,7,paint);break;
            case "search":canvas.drawCircle(10,10,6,paint);line(canvas,15,15,21,21);break;
            case "filter":path(canvas,3,4,21,4,14,12,14,19,10,21,10,12,3,4);break;
            case "plus": case "medical":line(canvas,12,5,12,19);line(canvas,5,12,19,12);if(name.equals("medical"))canvas.drawCircle(12,12,10,paint);break;
            case "pencil":path(canvas,4,16,16,4,20,8,8,20,3,21,4,16);line(canvas,13,7,17,11);break;
            case "back":path(canvas,13,5,6,12,13,19);line(canvas,6,12,21,12);break;
            case "arrow":path(canvas,9,5,16,12,9,19);break;
            case "pitch":canvas.drawRoundRect(2,4,22,20,2,2,paint);line(canvas,12,4,12,20);canvas.drawCircle(12,12,3,paint);path(canvas,2,8,6,8,6,16,2,16);path(canvas,22,8,18,8,18,16,22,16);break;
            case "trophy":path(canvas,7,3,17,3,17,10,15,14,12,16,9,14,7,10,7,3);path(canvas,7,5,3,5,3,9,5,12,8,12);path(canvas,17,5,21,5,21,9,19,12,16,12);line(canvas,12,16,12,21);line(canvas,7,22,17,22);break;
            case "clock":canvas.drawCircle(12,12,9,paint);path(canvas,12,6,12,12,16,14);break;
            case "upload": case "download":canvas.drawRoundRect(3,17,21,22,1,1,paint);if(name.equals("upload")){path(canvas,7,8,12,3,17,8);line(canvas,12,3,12,17);}else{path(canvas,7,12,12,17,17,12);line(canvas,12,3,12,17);}break;
            case "stats":path(canvas,3,3,3,21,22,21);line(canvas,8,17,8,11);line(canvas,13,17,13,5);line(canvas,18,17,18,8);break;
            case "check":path(canvas,4,12,9,17,20,6);break;
            case "shirt":path(canvas,8,3,4,5,1,10,5,12,6,9,6,22,18,22,18,9,19,12,23,10,20,5,16,3,14,6,10,6,8,3);break;
            default:canvas.drawCircle(12,12,9,paint);path(canvas,12,7,17,11,15,17,9,17,7,11,12,7);break;
        }
        canvas.restore();
    }
    @Override public void setAlpha(int alpha){paint.setAlpha(alpha);invalidateSelf();}
    @Override public void setColorFilter(ColorFilter filter){paint.setColorFilter(filter);invalidateSelf();}
    @Override public int getOpacity(){return PixelFormat.TRANSLUCENT;}
}
