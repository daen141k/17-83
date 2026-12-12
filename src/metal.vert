attribute vec4 paint;
attribute vec4 surface;
uniform mat4 lightMatrix;
varying vec3 vNormal, vPosition, vLight, vLocal;
varying vec4 vColor, vSurface;
void main(){
  vec4 world = modelMatrix * vec4(position,1.);
  vNormal=normalize(mat3(modelMatrix)*normal);
  vLocal=position;
  vPosition=world.xyz;
  vLight=(lightMatrix*world).xyz*.5+.5;
  vSurface=surface;
  vColor=paint;
  gl_Position = projectionMatrix * viewMatrix * world;
}
