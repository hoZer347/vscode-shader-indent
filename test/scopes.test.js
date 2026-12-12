const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const textmate = require('vscode-textmate');
const oniguruma = require('vscode-oniguruma');

const BaseExtensionPrefix = 'xiake-1.unity-shader-tools-';
const ExtensionsFolder = process.env.SHADER_INDENT_EXTENSIONS || path.join(os.homedir(), '.vscode', 'extensions');
const Root = path.join(__dirname, '..');
const Fixture = path.join(__dirname, 'fixtures', 'sample.shader');

const Expectations = [
	{ line: 'Properties', text: 'Properties', scope: 'storage.type.shaderlab' },
	{ line: '_Hidden', text: 'HideInInspector', scope: 'entity.other.attribute-name.shaderlab' },
	{ line: '_Hidden', text: '_Hidden', scope: 'variable.other.property.shaderlab' },
	{ line: '_Hidden', text: 'Float', scope: 'support.type.property-type.shaderlab' },
	{ line: '_Strength (', text: '_Strength', scope: 'variable.other.property.shaderlab' },
	{ line: '_Strength (', text: 'Range', scope: 'support.type.property-type.shaderlab' },
	{ line: '_Strength (', text: '"Strength"', scope: 'string.quoted.double.shaderlab' },
	{ line: '_Tint', text: 'Color', scope: 'support.type.property-type.shaderlab' },
	{ line: '"Queue"', text: '"Queue"', scope: 'string.quoted.double.shaderlab' },
	{ line: '"Queue"', text: '"Transparent"', scope: 'meta.tags.shaderlab' },
	{ line: 'Ref 2', text: 'Ref', scope: 'keyword.other.stencil.shaderlab' },
	{ line: 'Comp Always', text: 'Always', scope: 'constant.language.stencil.shaderlab' },
	{ line: '#pragma', text: '#pragma', scope: 'keyword.control.directive.include.hlsl' },
	{ line: '#pragma', text: 'vertex vert', scope: 'meta.preprocessor.include.hlsl' },
	{ line: '"UnityCG.cginc"', text: '"UnityCG.cginc"', scope: 'string.quoted.double.include.hlsl' },
	{ line: '<HLSLSupport', text: '<HLSLSupport.cginc>', scope: 'string.quoted.other.lt-gt.include.hlsl' },
	{ line: 'UNITY_DEFINE_INSTANCED_PROP', text: 'UNITY_DEFINE_INSTANCED_PROP', scope: 'support.function.macro.hlsl' },
	{ line: 'UNITY_INSTANCING_BUFFER_START', text: 'UNITY_INSTANCING_BUFFER_START', scope: 'support.function.macro.hlsl' },
	{ line: 'UNITY_TWO_PI', text: 'UNITY_TWO_PI', scope: 'support.constant.unity.hlsl' },
	{ line: 'UNITY_TWO_PI', text: 'rgba', scope: 'variable.other.member.swizzle.hlsl' },
	{ line: 'UNITY_TWO_PI', text: 'xy', scope: 'variable.other.member.swizzle.hlsl' },
	{ line: 'float4 Shade', text: 'Shade', scope: 'entity.name.function.hlsl' }
];

function ReadGrammar(file)
{
	return textmate.parseRawGrammar(fs.readFileSync(file, 'utf8'), file);
}

function FindBaseExtension()
{
	const found = fs.readdirSync(ExtensionsFolder).filter((name) => name.startsWith(BaseExtensionPrefix)).sort().pop();
	assert.ok(found, `Unity Shader Tools is not installed in ${ExtensionsFolder}`);
	return path.join(ExtensionsFolder, found);
}

async function LoadGrammar()
{
	const wasm = fs.readFileSync(path.join(path.dirname(require.resolve('vscode-oniguruma')), 'onig.wasm')).buffer;
	await oniguruma.loadWASM(wasm);
	const base = FindBaseExtension();
	const manifest = JSON.parse(fs.readFileSync(path.join(Root, 'package.json'), 'utf8'));
	const files = {
		'source.shaderlab': path.join(base, 'syntaxes', 'shaderlab.tmLanguage.json'),
		'source.hlsl': path.join(base, 'syntaxes', 'hlsl.tmLanguage.json')
	};
	const injections = {};
	for (const grammar of manifest.contributes.grammars)
	{
		files[grammar.scopeName] = path.join(Root, grammar.path);
		for (const target of grammar.injectTo)
			(injections[target] = injections[target] || []).push(grammar.scopeName);
	}
	const registry = new textmate.Registry({
		onigLib: Promise.resolve({
			createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
			createOnigString: (text) => new oniguruma.OnigString(text)
		}),
		loadGrammar: async (scopeName) => files[scopeName] ? ReadGrammar(files[scopeName]) : null,
		getInjections: (scopeName) => injections[scopeName] || []
	});
	return registry.loadGrammar('source.shaderlab');
}

function Tokenise(grammar)
{
	const lines = fs.readFileSync(Fixture, 'utf8').split(/\r?\n/);
	let state = textmate.INITIAL;
	return lines.map((line) =>
	{
		const result = grammar.tokenizeLine(line, state);
		state = result.ruleStack;
		return { line, tokens: result.tokens };
	});
}

function ScopesOf(
	lines,
	expectation)
{
	const found = lines.find((entry) => entry.line.includes(expectation.line));
	assert.ok(found, `no line contains ${expectation.line}`);
	const start = found.line.indexOf(expectation.text);
	assert.ok(start >= 0, `${expectation.text} is not on ${found.line.trim()}`);
	const covering = found.tokens.filter((token) => token.startIndex < start + expectation.text.length && token.endIndex > start);
	return covering.map((token) => token.scopes);
}

test('shader scopes', async (context) =>
{
	const lines = Tokenise(await LoadGrammar());
	for (const expectation of Expectations)
	{
		await context.test(`${expectation.text} is ${expectation.scope}`, () =>
		{
			const scopes = ScopesOf(lines, expectation);
			assert.ok(scopes.every((stack) => stack.includes(expectation.scope)), JSON.stringify(scopes));
		});
	}
});
