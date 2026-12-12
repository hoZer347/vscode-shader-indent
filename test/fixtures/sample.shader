Shader "Test/Sample"
{
	Properties
	{
		[HideInInspector] _Hidden ("Hidden", Float) = 1
		_Strength ("Strength", Range(0, 1)) = 0.5
		_Tint ("Tint", Color) = (1, 1, 1, 1)
	}

	SubShader
	{
		Tags
		{
			"Queue" = "Transparent"
		}

		Pass
		{
			Stencil
			{
				Ref 2
				Comp Always
			}

			CGPROGRAM
			#pragma vertex vert
			#include "UnityCG.cginc"
			#include <HLSLSupport.cginc>

			UNITY_INSTANCING_BUFFER_START(Props)
				UNITY_DEFINE_INSTANCED_PROP(float, _Strength)
			UNITY_INSTANCING_BUFFER_END(Props)

			float4 Shade(float4 colour)
			{
				return colour.rgba * UNITY_TWO_PI + colour.xy.x;
			}
			ENDCG
		}
	}
}
