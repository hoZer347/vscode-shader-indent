# Shader Indent

Fills gaps in [Unity Shader Tools](https://marketplace.visualstudio.com/items?itemName=xiake-1.unity-shader-tools) so shaders indent and colour like Visual Studio.

- GLSL: Enter after `{`, `(` or `[` indents, typing `}` outdents
- ShaderLab: `Properties`, `Tags` and `Stencil` blocks are scoped when `{` is on its own line
- HLSL: `#include` strings, function-like `UNITY_*` macros and swizzles such as `.xy` get their own scopes

## Test

```
npm install
npm test
```
