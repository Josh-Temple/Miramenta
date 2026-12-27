#version 330
in vec3 world;
in vec3 n;
in vec3 ink;
in vec4 props;
uniform vec3 eye;
uniform vec3 sun;
uniform mat4 shadowVP;
uniform sampler2DShadow atlas;
uniform float scale;
uniform int place;
out vec4 colour;
float shadow(vec3 N) {
    vec3 p=(shadowVP*vec4(world+N*(0.00116*scale),1.)).xyz*.5+.5;
    if(p.x<=.002||p.x>=.998||p.y<=.002||p.y>=.998||p.z>=1.||p.z<=0.)return 1.;
    p.z-=.000151;
    vec2 d=vec2(.675)/vec2(textureSize(atlas,0));
    return .25*(texture(atlas,p+vec3(d,0.))+texture(atlas,p+vec3(-d,0.))+
        texture(atlas,p+vec3(d.x,-d.y,0.))+texture(atlas,p+vec3(-d.x,d.y,0.)));
}
void main() {
    float depth=1./gl_FragCoord.w;
    vec3 V=normalize(eye-world);
    vec3 N=normalize(n);
    if(dot(N,V)<0.)N=-N;
    float diffuse=clamp(dot(N,sun),0.,1.);
    float lit=diffuse>0.01?shadow(N):0.;
    float hemi=N.z*.5+.5;
    vec3 sky=mix(vec3(.21,.14,.092),vec3(.56,.68,.83),hemi);
    float back=pow(1.-max(dot(V,N),0.),3.);
    vec3 H=normalize(sun+V);
    float m=props.y;
    float gloss=1.-props.x;
    float spec=pow(max(dot(N,H),0.),mix(15.,110.,gloss));
    vec3 a=ink;
    if(props.w>0.) a *= 1.-.06*sin(world.x*87.+world.y*124.+sin(world.x*24.))*sin(world.z*13.);
    vec3 direct=vec3(1.035,.888,.70)*diffuse*lit;
    if(place==2) sky+=vec3(.10,.083,.06)+.23*max(dot(N,normalize(vec3(1.8,1.6,.45))),0.)*vec3(.79,.95,1.09);
    vec3 tint=a*(sky+direct+props.z)+
        (mix(vec3(.11*gloss),a*1.03,m)*spec*lit)+
        back*(.028+m*.10)*vec3(.88,.86,.79);
    if (props.w<-.5) {
        tint=mix(vec3(1.0,.758,.495),vec3(.183,.515,.719),smoothstep(-.025,.39,-V.z));
    } else if(props.z>.25) {
        tint=a*(.56+props.z*.72);
    } else {
        tint=mix(tint,vec3(.76,.85,.86),min(.26,max(depth-13.,0.)*.00157));
    }
    colour=vec4(tint,depth);
}
