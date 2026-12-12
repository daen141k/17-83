uniform sampler2D randomField;
uniform float time,wind,opening;
uniform vec3 source;
varying vec3 p,n;
varying float lightLevel;

vec3 grain(vec2 q){
 return texture2D(randomField,q/256.).rgb-.5;
}
void main(){
 vec2 uv=p.xz+vec2(.31,-.23)*p.y;
 vec3 a=grain(uv*1.9);
 vec3 b=grain(uv*7.+a.xy);
 vec3 c=grain(uv*26.+b.xy*1.7);
 vec3 d=grain(uv*114.);
 float vein=smoothstep(.03,.46,.13-n.y*.26+.36*a.z+.34*b.z+.28*c.z+abs(n.z)*.59);
 float ice=vein*.72+.14;
 vec3 N=normalize(n+(a*.26+b*.5+c*.77+d*.92)*ice);
 float light=dot(N,normalize(vec3(1.,.352,.04)));
 vec3 eye=normalize(cameraPosition-p);
 float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),4.);
 float occlusion=exp(-dot(p.xz*p.xz,vec2(.122,.36)));
 float penumbra=exp(-dot((p.xz+vec2(1.3,-.6))*(p.xz+vec2(1.3,-.6)),vec2(.077,.222)));
 float cavity=clamp(.17+.86*N.y-.1*vein,0.,1.);
 vec3 col=mix(vec3(.168,.205,.28),vec3(.432,.462,.538),cavity);
 col+=vec3(.405,.41,.4)*smoothstep(.06,.91,light)*(.18+.82*lightLevel)*(1.-.86*penumbra);
 col+=.062*fresnel+.066*pow(max(0.,dot(reflect(-eye,N),source)),13.);
 col*=.96-vein*.18-.42*occlusion-.144*penumbra;
 col+=.062*c.z+.044*d.y;
 col*=1.-.18*smoothstep(3.,11.,p.z);
 col+=vec3(.37,.56,.8)*occlusion*(.14+wind*.21);
 // Spindrift sweeps across the hollows, closer to the surface than the high fog.
 float drift=grain(vec2(uv.x*.52-time*.71,uv.y*1.73)).y+.43*grain(uv*vec2(1.35,6.1)-vec2(time*1.31,0.)).z;
 col=mix(col,vec3(.864,.905,.95),(.145+.17*wind)*smoothstep(-.33,.63,drift));
 float far=max(0.,-p.z);
 float mist=1.-exp(-far*.057);
 mist+=.22*exp(-.51*abs(p.y+.83))*smoothstep(1.,13.,far);
 float powder=grain(vec2(uv.x*.19-.44*time,uv.y*.43)).x;
 mist+=smoothstep(-.21,.52,powder)*.14;
 vec3 fog=mix(vec3(.465,.515,.6),vec3(.804,.834,.871),smoothstep(-.49,.71,-eye.x));
 col=mix(col,fog,clamp(mist,0.,1.));
 gl_FragColor=vec4(mix(col,vec3(.176,.214,.298),.82*opening),1.);
}
