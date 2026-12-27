#version 330
uniform mat4 vp;
uniform sampler2D poses;
in vec3 pos;
in vec3 normal;
in vec4 paint;  // Linear RGB and the row index of the rigid transform.
in vec4 surface;
out vec3 world;
out vec3 n;
out vec3 ink;
out vec4 props;
void main() {
    int j=int(paint.w);
    mat4 m=mat4(texelFetch(poses,ivec2(0,j),0),texelFetch(poses,ivec2(1,j),0),
                texelFetch(poses,ivec2(2,j),0),texelFetch(poses,ivec2(3,j),0));
    vec4 pt=m*vec4(pos,1.);
    world=pt.xyz;
    n=normalize(transpose(inverse(mat3(m)))*normal);
    ink=paint.rgb;
    props=surface;
    gl_Position=vp*pt;
}
