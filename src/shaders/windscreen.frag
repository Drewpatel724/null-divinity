varying vec3 vLocal,vWorld,vNormal;
varying vec2 vUv;
varying float vPart;
uniform vec3 uEye;
uniform mat4 modelMatrix;
uniform sampler2D uNoise;
void main(){
  vec3 eye=normalize(uEye-vWorld),n=normalize(vNormal);
  vec3 ray=reflect(-eye,n);
  float rim=pow(1.-clamp(abs(dot(eye,n)),0.,1.),3.);
  vec3 sun=normalize(vec3(.305,.109,-1.));
  float sky=smoothstep(-.41,.61,ray.y);
  vec3 reflected=mix(vec3(.08,.157,.207),vec3(1.12,.897,.731),sky);
  reflected+=vec3(1.21,.831,.542)*pow(max(dot(ray,sun),0.),19.);
  if(vPart>15.5){
    // Two thin bands of canopy light sweep over the outer visor.
    vec2 p=vUv*2.-1.;
    float dist=length(p);
    float edge=smoothstep(.681,.958,dist);
    vec3 local=normalize(ray*mat3(modelMatrix));
    float lamp=smoothstep(.021,.413,local.z)*(1.-smoothstep(.28,.61,abs(local.x+.193)));
    float arc=exp(-abs(local.y-.873+.084*local.x)*21.)*smoothstep(.11,.51,p.y)*lamp;
    float lower=exp(-abs(ray.y+.738+.131*ray.x)*28.)*smoothstep(.24,.59,-p.y);
    float column=exp(-abs(ray.x+.833)*21.)*edge;
    vec3 glass=reflected*vec3(.444,.676,.938)+vec3(.017,.081,.098);
    glass+=vec3(1.24,.963,.584)*arc+vec3(.243,.537,.917)*(lower+column);
    float opacity=.022+.169*edge+.379*rim+.143*arc+.143*column;
    gl_FragColor=vec4(glass,opacity);
    return;
  }
  vec2 inset=min(vUv,1.-vUv);
  float seal=1.-smoothstep(.012,.051,min(inset.x,inset.y));
  float stripe=1.-smoothstep(.016,.085,abs(vUv.x-.81+.213*vUv.y));
  float dust=texture2D(uNoise,vLocal.xy*vec2(.504,2.112)).r;
  float haze=.021+.092*stripe+.371*seal+.349*rim+.024*dust;
  gl_FragColor=vec4(reflected*vec3(.68,.916,1.12)+vec3(.029,.065,.093),haze);
}
