#version 330
in vec2 uv;
uniform sampler2D layers;
uniform float focalPixels;
out vec4 outcolor;
const vec2 tap[8]=vec2[8](vec2(.28,.0),vec2(-.22,.25),vec2(.05,-.43),vec2(.36,.38),
                        vec2(-.62,-.1),vec2(.57,-.38),vec2(-.23,.81),vec2(-.38,-.87));
void main() {
    vec2 px=1./vec2(textureSize(layers,0));
    vec4 src=texture(layers,uv);
    float radius=clamp(.046*focalPixels/max(.2,src.a),3.,31.);
    float reach=radius*src.a/focalPixels;
    float occlusion=0.;
    if(src.a<34.){
        for(int i=0;i<8;i++){
            vec2 delta=px*tap[i]*radius;
            float a=texture(layers,uv+delta).a;
            float b=texture(layers,uv-delta).a;
            vec2 t=(vec2(a,b)-src.a)/max(reach,.001);
            vec2 response=clamp(-t*2.55,vec2(-1),vec2(1))*(1.-smoothstep(vec2(.53),vec2(1.93),abs(t)));
            occlusion+=max(0.,response.x+response.y);
        }
    }
    vec2 r=2.*uv-1.;
    vec3 x=max(vec3(0.),src.rgb*(1.-occlusion*.037)*(.994-.036*dot(r,r)));
    // Soft shoulder on highlights. Output sRGB, before the video colour conversion.
    vec3 low=min(x,vec3(.72));
    vec3 high=vec3(.28)*(1.-exp(-max(x-vec3(.72),vec3(0.))/.28));
    x=low+high;
    vec3 rgb=mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
    outcolor=vec4(rgb,1.);
}
