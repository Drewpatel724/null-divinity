attribute vec2 section;
uniform vec4 uGreeting;
varying vec3 vLocal,vWorld,vNormal;
varying vec2 vUv;
varying float vPart;
void swivel(inout vec3 p,inout vec3 n,vec2 joint,float angle){
  float c=cos(angle),s=sin(angle);
  mat2 r=mat2(c,s,-s,c);
  p.xy=joint+r*(p.xy-joint);
  n.xy=r*n.xy;
}
void main(){
  vec3 p=position,n=normal;
  float joint=section.y;
  if(joint>.5){
    float rest=1.-uGreeting.x,wave=uGreeting.y,look=uGreeting.z;
    if(joint>4.5){
      swivel(p,n,vec2(-.299,-.253),-.088*look);
    }else if(joint>3.5){
      swivel(p,n,vec2(.105,.09),.101*look+.033*wave);
    }else{
      if(joint>2.5)swivel(p,n,vec2(.411,.195),.18*rest+.34*wave);
      if(joint>1.5)swivel(p,n,vec2(.39,.033),-1.69*rest+.178*wave);
      swivel(p,n,vec2(.243,.017),-1.17*rest-.034*wave);
    }
  }
  vec4 world=modelMatrix*vec4(p,1.);
  vWorld=world.xyz;
  vNormal=normalize(mat3(modelMatrix)*n);
  vLocal=position;
  vUv=uv;
  vPart=section.x;
  gl_Position=projectionMatrix*viewMatrix*world;
}

