uniform sampler2D uNoise;
varying vec4 vBeam;
varying vec4 vColor;
varying vec2 vPhase;
void main(){
 float along=vBeam.x,across=abs(vBeam.y),k=vBeam.z,dt=vBeam.w;
 float glow=1.-smoothstep(.01,.98,across);
 float taper=1.-smoothstep(.93,1.,along);
 float charge=texture2D(uNoise,vec2(vPhase.x*.14-dt*2.,k*.21+.086*vBeam.y+dt)).r;
 vec3 light=vColor.rgb;
 float lightness=glow*glow;
 if(k<.5){
    lightness=exp(-across*across*4.9);
    light*=.46+1.16*charge;
 }else if(k<1.5){
    light+=vec3(.87,.91,.97)*glow*glow*(.29+.63*charge);
    lightness=glow;
 }else{
    light+=.19*glow;
    lightness=glow*(.18+1.44*charge);
 }
 float front=1.-smoothstep(.01,.14,abs(dt*4.51-along));
 if(vPhase.y>.5)taper=mix(taper,1.,.67);
 gl_FragColor=vec4(light*lightness*(.91+.32*front)*vColor.a*taper,1.);
}
