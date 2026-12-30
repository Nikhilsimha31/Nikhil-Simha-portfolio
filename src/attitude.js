// Unit quaternions [x,y,z,w] rotate ship-local axes into world space.
// Use the same convention as Three.js, including the -Z forward axis.
// This module also runs in the lightweight renderer without WebGL.
const Attitude=(()=>{
  const {sin,cos,hypot,atan2}=Math;
  function unit(x,y,z,w){
    const k=1/hypot(x,y,z,w);
    return [x*k,y*k,z*k,w*k];
  }
  // Used for initial headings, guided arrivals and explicit leveling.
  function heading(yaw,pitch=0,roll=0){
    const a=sin(-yaw/2),b=cos(-yaw/2),p=sin(pitch/2),q=cos(pitch/2);
    const s=sin(roll/2),c=cos(roll/2);
    return unit(b*p*c+a*q*s,a*q*c-b*p*s,b*q*s-a*p*c,b*q*c+a*p*s);
  }
  function rotate([x,y,z,w],pitch,yaw,roll){
    // Exponentiate one local rotation vector. Simultaneous commands
    // have no preferred order, even while crossing either vertical.
    const angle=hypot(pitch,yaw,roll);
    if(!angle)return [x,y,z,w];
    const k=sin(angle*.5)/angle;
    const a=pitch*k,b=-yaw*k,c=roll*k,d=cos(angle*.5);
    return unit(w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,
      w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c);
  }
  function axes([x,y,z,w]){
    return {
      right:[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],
      up:[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],
      front:[-2*(x*z+w*y),2*(w*x-y*z),2*(x*x+y*y)-1]
    };
  }
  function set(s,q){
    s.orientation=q;
    const {front,right,up}=s.axes=axes(q);
    // Heading and elevation are readouts only. At a pole there's no
    // horizontal bearing, so keep the last one for the map and leveling.
    const horizontal=hypot(front[0],front[2]);
    s.pitch=atan2(front[1],horizontal);
    if(horizontal>1e-7){
      const delta=atan2(front[0],-front[2])-s.yaw;
      s.yaw+=atan2(sin(delta),cos(delta));
      s.roll=atan2(right[1],up[1]);
    }
  }
  function interpolate(a,b,t){
    const dot=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];
    // Pick the short arc. Near coincidence linear interpolation avoids
    // division by a vanishing sine.
    const angle=Math.acos(Math.min(1,Math.abs(dot)));
    const u=angle<.001?1-t:sin((1-t)*angle)/sin(angle);
    const v=(dot<0?-1:1)*(angle<.001?t:sin(t*angle)/sin(angle));
    return unit(a[0]*u+b[0]*v,a[1]*u+b[1]*v,a[2]*u+b[2]*v,a[3]*u+b[3]*v);
  }
  return {heading,axes,rotate,interpolate,set};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Attitude;
