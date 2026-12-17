'use strict';

// WX's iOS Canvas can expose ordinary path commands but omit roundRect.
// Append the same rounded rectangle to the caller's existing path. Never
// reset that path or paint it here. These art call sites use a scalar radius.
function roundRectPath(ctx,x,y,width,height,radius) {
  if(typeof ctx.roundRect==='function')return ctx.roundRect(x,y,width,height,radius);
  if(typeof radius!=='number'||!Number.isFinite(radius)||radius<0)throw new RangeError('Expected a nonnegative scalar roundRect radius.');
  if(![x,y,width,height].every(Number.isFinite))return;
  const right=x+width,bottom=y+height;
  if(width<0||height<0)throw new RangeError('Negative dimensions are not used by JJ roundRect paths.');
  const r=Math.min(radius,width/2,height/2);
  if(r===0){ctx.rect(x,y,width,height);return;}
  ctx.moveTo(x+r,y);
  ctx.lineTo(right-r,y);
  ctx.arc(right-r,y+r,r,-Math.PI/2,0);
  ctx.lineTo(right,bottom-r);
  ctx.arc(right-r,bottom-r,r,0,Math.PI/2);
  ctx.lineTo(x+r,bottom);
  ctx.arc(x+r,bottom-r,r,Math.PI/2,Math.PI);
  ctx.lineTo(x,y+r);
  ctx.arc(x+r,y+r,r,Math.PI,1.5*Math.PI);
  ctx.closePath();
  ctx.moveTo(x,y);
}
// The cinema's frosted glass uses a single ellipse. Under an affine
// transform a unit circle produces the same ellipse arc on the native path.
function ellipsePath(ctx,x,y,rx,ry,rotation,start,end,anticlockwise) {
  if(typeof ctx.ellipse==='function')return ctx.ellipse(x,y,rx,ry,rotation,start,end,anticlockwise);
  if(![x,y,rx,ry,rotation,start,end].every(Number.isFinite))return;
  if(rx<0||ry<0)throw new RangeError('Expected nonnegative ellipse radii.');
  if(rx===0||ry===0)throw new RangeError('Degenerate ellipse not used by JJ.');
  ctx.save();
  try {
    ctx.translate(x,y);
    ctx.rotate(rotation);
    ctx.scale(rx,ry);
    ctx.arc(0,0,1,start,end,Boolean(anticlockwise));
  } finally { ctx.restore(); }
}
module.exports={roundRectPath,ellipsePath};
